import { NextRequest, NextResponse } from 'next/server'
import { markReviewed } from '@/lib/api/reconciliation'
import { currentUserId, unauthorized, notFound } from '@/lib/api/session'

/** Mark an entity as reviewed: removes its reconciliation flag. */
export async function POST(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await currentUserId()
    if (!userId) return unauthorized()

    const { id } = await params
    const cleared = await markReviewed(id, userId)
    if (cleared === null) return notFound('Entity')

    return NextResponse.json({ success: true, cleared })
  } catch (error) {
    console.error('Error clearing reconciliation status:', error)
    return NextResponse.json({ error: 'Failed to mark entity as reviewed' }, { status: 500 })
  }
}
