// First-run guide state. A user is onboarded once they finish or skip the
// guide (users.onboarded_at). Until then, a user with no projects gets a first
// project created for them, and the guide shows in whichever project they open.
import { prisma } from '@/lib/prisma'

export const FIRST_PROJECT_NAME = 'My first map'

export interface OnboardingState {
  onboardedAt: Date | null
}

/** Null if the user no longer exists. */
export async function getOnboarding(userId: string): Promise<OnboardingState | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { onboardedAt: true },
  })
  return user ? { onboardedAt: user.onboardedAt } : null
}

/** Mark the guide done. Idempotent: the first timestamp is kept. Null if the user no longer exists. */
export async function completeOnboarding(userId: string): Promise<OnboardingState | null> {
  await prisma.user.updateMany({
    where: { id: userId, onboardedAt: null },
    data: { onboardedAt: new Date() },
  })
  return getOnboarding(userId)
}

/**
 * First run: if the user hasn't onboarded and has no projects, create their
 * first project and return its id; otherwise null. The user row is locked
 * for the transaction so two concurrent page loads can't create two projects.
 */
export async function ensureFirstProject(userId: string): Promise<string | null> {
  return prisma.$transaction(async tx => {
    const locked = await tx.$queryRaw<Array<{ onboarded_at: Date | null }>>`
      SELECT "onboarded_at" FROM "public"."users" WHERE "id" = ${userId} FOR UPDATE`
    if (locked.length === 0 || locked[0].onboarded_at) return null
    if ((await tx.project.count({ where: { ownerId: userId } })) > 0) return null
    const project = await tx.project.create({
      data: { name: FIRST_PROJECT_NAME, ownerId: userId },
      select: { id: true },
    })
    return project.id
  })
}
