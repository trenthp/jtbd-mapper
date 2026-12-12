import { NextRequest, NextResponse } from 'next/server'
import { getProjectStatuses } from '@/lib/api/reconciliation'
import { currentUserId, unauthorized, notFound } from '@/lib/api/session'

/** Flagged entities for a project. */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await currentUserId()
    if (!userId) return unauthorized()

    const { id } = await params
    const statuses = await getProjectStatuses(id, userId)
    if (!statuses) return notFound('Project')

    return NextResponse.json({ statuses })
  } catch (error) {
    console.error('Error fetching reconciliation statuses:', error)
    return NextResponse.json({ error: 'Failed to fetch reconciliation statuses' }, { status: 500 })
  }
}
