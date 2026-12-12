// Session helpers for API route handlers. Every data function in lib/api
// takes the caller's userId and only touches that user's projects; anything
// belonging to someone else is reported as not found, never as forbidden.
import { NextResponse } from 'next/server'
import { auth } from '@/auth'

/** The signed-in user's id, or null. */
export async function currentUserId(): Promise<string | null> {
  const session = await auth()
  return session?.user?.id ?? null
}

export function unauthorized() {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
}

export function notFound(resource: string) {
  return NextResponse.json({ error: `${resource} not found` }, { status: 404 })
}

