import { NextRequest, NextResponse } from 'next/server'
import { getEntity, updateEntity, deleteEntity } from '@/lib/api/entities'
import { recordEntityChange, planDeletionImpact, flagDeletionImpact } from '@/lib/api/reconciliation'
import { currentUserId, unauthorized, notFound } from '@/lib/api/session'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await currentUserId()
    if (!userId) return unauthorized()

    const { id } = await params
    const entity = await getEntity(id, userId)
    if (!entity) return notFound('Entity')

    return NextResponse.json({ entity })
  } catch (error) {
    console.error('Error fetching entity:', error)
    return NextResponse.json(
      { error: 'Failed to fetch entity' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await currentUserId()
    if (!userId) return unauthorized()

    const { id } = await params
    const body = await request.json()

    // Remove fields that shouldn't be updated directly
    const {
      id: entityId,
      createdAt,
      project,
      fromConnections,
      toConnections,
      reconciliationStatus,
      changeEvents,
      triggeredReconciliations,
      ...updateData
    } = body

    const before = await getEntity(id, userId)
    if (!before) return notFound('Entity')

    const updated = await updateEntity(id, userId, updateData)
    if (!updated) return notFound('Entity')
    const { affected } = await recordEntityChange(before, updated, userId)
    // Re-read so the returned entity reflects its (possibly cleared) status
    const entity = await getEntity(id, userId)

    return NextResponse.json({ entity, affected })
  } catch (error) {
    console.error('Error updating entity:', error)
    return NextResponse.json(
      { error: 'Failed to update entity' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await currentUserId()
    if (!userId) return unauthorized()

    const { id } = await params
    const entity = await getEntity(id, userId)
    if (!entity) return notFound('Entity')

    const plan = await planDeletionImpact(entity)
    if (!(await deleteEntity(id, userId))) return notFound('Entity')
    const affected = await flagDeletionImpact(plan)

    return NextResponse.json({ success: true, affected })
  } catch (error) {
    console.error('Error deleting entity:', error)
    return NextResponse.json(
      { error: 'Failed to delete entity' },
      { status: 500 }
    )
  }
}