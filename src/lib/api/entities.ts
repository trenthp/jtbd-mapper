import { prisma } from '@/lib/prisma'
import { EntityStatus, Prisma } from '@prisma/client'
import { EntityWithRelations } from '@/lib/types'
import { ownsProject } from '@/lib/api/projects'
import { isRecordNotFound } from '@/lib/api/errors'

const entityInclude = {
  project: true,
  fromConnections: true,
  toConnections: true,
  reconciliationStatus: true,
} as const

/** Restricts an entity query to projects owned by `userId`. */
const ownedBy = (userId: string) => ({ project: { ownerId: userId } })

/** Returns null if the user doesn't own `data.projectId`. */
export async function createEntity(
  userId: string,
  data: {
    id?: string
    projectId: string
    type: string
    layer: number
    title: string
    description?: string
    data: Prisma.InputJsonValue
    positionX: number
    positionY: number
    tags?: string[]
    status?: EntityStatus
  }
): Promise<EntityWithRelations | null> {
  if (!(await ownsProject(data.projectId, userId))) return null

  const entity = await prisma.entity.create({
    data: {
      ...data,
      tags: data.tags || [],
      status: data.status || 'ACTIVE',
    },
    include: entityInclude,
  })

  return entity as EntityWithRelations
}

/**
 * Update an entity's fields. An entity can't be moved to another project.
 * Returns null if the entity doesn't exist or isn't the user's.
 */
export async function updateEntity(
  entityId: string,
  userId: string,
  data: Prisma.EntityUncheckedUpdateInput
): Promise<EntityWithRelations | null> {
  const { projectId: _projectId, id: _id, ...updates } = data
  try {
    const entity = await prisma.entity.update({
      where: { id: entityId, ...ownedBy(userId) },
      data: updates,
      include: entityInclude,
    })
    return entity as EntityWithRelations
  } catch (error) {
    if (isRecordNotFound(error)) return null
    throw error
  }
}

/** Returns false if the entity doesn't exist or isn't the user's. */
export async function deleteEntity(entityId: string, userId: string): Promise<boolean> {
  const { count } = await prisma.entity.deleteMany({
    where: { id: entityId, ...ownedBy(userId) },
  })
  return count > 0
}

export async function getEntity(entityId: string, userId: string): Promise<EntityWithRelations | null> {
  const entity = await prisma.entity.findFirst({
    where: { id: entityId, ...ownedBy(userId) },
    include: entityInclude,
  })

  return entity as EntityWithRelations | null
}

/** All entities in a project, or null if the user doesn't own it. */
export async function getEntitiesByProject(
  projectId: string,
  userId: string
): Promise<EntityWithRelations[] | null> {
  if (!(await ownsProject(projectId, userId))) return null

  const entities = await prisma.entity.findMany({
    where: { projectId },
    include: entityInclude,
    orderBy: [
      { layer: 'asc' },
      { createdAt: 'asc' },
    ],
  })

  return entities as EntityWithRelations[]
}
