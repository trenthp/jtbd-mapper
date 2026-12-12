import { Prisma } from '@prisma/client'

/**
 * Prisma's "record to update/delete not found". Owner-scoped updates use a
 * `where` that includes the owner, so this also means "not yours".
 */
export function isRecordNotFound(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025'
}
