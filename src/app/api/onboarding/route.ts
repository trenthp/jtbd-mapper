import { NextResponse } from 'next/server'
import { completeOnboarding, getOnboarding } from '@/lib/api/onboarding'
import { currentUserId, unauthorized, notFound } from '@/lib/api/session'

/** Whether the signed-in user has finished (or skipped) the first-run guide. */
export async function GET() {
  try {
    const userId = await currentUserId()
    if (!userId) return unauthorized()

    const onboarding = await getOnboarding(userId)
    if (!onboarding) return notFound('User')

    return NextResponse.json({ onboarding })
  } catch (error) {
    console.error('Error fetching onboarding state:', error)
    return NextResponse.json({ error: 'Failed to fetch onboarding state' }, { status: 500 })
  }
}

/** Mark the guide finished or skipped. No body. */
export async function POST() {
  try {
    const userId = await currentUserId()
    if (!userId) return unauthorized()

    const onboarding = await completeOnboarding(userId)
    if (!onboarding) return notFound('User')

    return NextResponse.json({ onboarding })
  } catch (error) {
    console.error('Error completing onboarding:', error)
    return NextResponse.json({ error: 'Failed to complete onboarding' }, { status: 500 })
  }
}
