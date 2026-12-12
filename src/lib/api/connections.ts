import { prisma } from '@/lib/prisma'
import { ConnectionType, ConnectionStrength } from '@prisma/client'
import { LayerConnectionWithEntities } from '@/lib/types'
import { ownsProject } from '@/lib/api/projects'
import { isRecordNotFound } from '@/lib/api/errors'

const connectionInclude = {
  project: true,
  fromEntity: true,
  toEntity: true,
} as const

/** Restricts a connection/entity query to projects owned by `userId`. */
const ownedBy = (userId: string) => ({ project: { ownerId: userId } })

export type ConnectionValidation =
  | { valid: true }
  | { valid: false; reason: string; notFound?: boolean }

/**
 * Check a proposed connection: both entities must be the user's, in
 * `projectId`, on the same or adjacent layers, and not already connected.
 * Entities the user can't see are reported as not found.
 */
export async function validateConnection(
  userId: string,
  projectId: string,
  fromEntityId: string,
  toEntityId: string
): Promise<ConnectionValidation> {
  const [fromEntity, toEntity] = await Promise.all([
    prisma.entity.findFirst({ where: { id: fromEntityId, ...ownedBy(userId) } }),
    prisma.entity.findFirst({ where: { id: toEntityId, ...ownedBy(userId) } }),
  ])

  if (!fromEntity || !toEntity) {
    return { valid: false, reason: 'One or both entities not found', notFound: true }
  }

  if (fromEntity.projectId !== projectId || toEntity.projectId !== projectId) {
    return { valid: false, reason: 'Entities must be in the same project' }
  }

  // Allow connections between same layer or adjacent layers
  if (Math.abs(fromEntity.layer - toEntity.layer) > 1) {
    return { valid: false, reason: 'Connections can only be made between same layer or adjacent layers' }
  }

  const existingConnection = await prisma.layerConnection.findFirst({
    where: { fromEntityId, toEntityId },
  })
  if (existingConnection) {
    return { valid: false, reason: 'Connection already exists between these entities' }
  }

  return { valid: true }
}

/**
 * Create a connection after `validateConnection` has passed. Layers are taken
 * from the entities. Returns null if either entity isn't the user's.
 */
export async function createConnection(
  userId: string,
  data: {
    id?: string
    projectId: string
    fromEntityId: string
    toEntityId: string
    connectionType: ConnectionType
    strength?: ConnectionStrength
    rationale?: string
  }
): Promise<LayerConnectionWithEntities | null> {
  const [fromEntity, toEntity] = await Promise.all([
    prisma.entity.findFirst({ where: { id: data.fromEntityId, projectId: data.projectId, ...ownedBy(userId) } }),
    prisma.entity.findFirst({ where: { id: data.toEntityId, projectId: data.projectId, ...ownedBy(userId) } }),
  ])
  if (!fromEntity || !toEntity) return null

  // Same layer or adjacent layers only (also checked by validateConnection)
  if (Math.abs(fromEntity.layer - toEntity.layer) > 1) {
    throw new Error('Connections can only be made between same layer or adjacent layers')
  }

  const connection = await prisma.layerConnection.create({
    data: {
      ...data,
      fromLayer: fromEntity.layer,
      toLayer: toEntity.layer,
      strength: data.strength || 'MEDIUM',
      createdBy: userId,
    },
    include: connectionInclude,
  })

  return connection as LayerConnectionWithEntities
}

/** Edit a connection's descriptive fields. Returns null if it isn't the user's. */
export async function updateConnection(
  connectionId: string,
  userId: string,
  data: { connectionType?: ConnectionType; strength?: ConnectionStrength; rationale?: string | null }
): Promise<LayerConnectionWithEntities | null> {
  try {
    const connection = await prisma.layerConnection.update({
      where: { id: connectionId, ...ownedBy(userId) },
      data,
      include: connectionInclude,
    })
    return connection as LayerConnectionWithEntities
  } catch (error) {
    if (isRecordNotFound(error)) return null
    throw error
  }
}

/** Returns false if the connection doesn't exist or isn't the user's. */
export async function deleteConnection(connectionId: string, userId: string): Promise<boolean> {
  const { count } = await prisma.layerConnection.deleteMany({
    where: { id: connectionId, ...ownedBy(userId) },
  })
  return count > 0
}

export async function getConnection(
  connectionId: string,
  userId: string
): Promise<LayerConnectionWithEntities | null> {
  const connection = await prisma.layerConnection.findFirst({
    where: { id: connectionId, ...ownedBy(userId) },
    include: connectionInclude,
  })

  return connection as LayerConnectionWithEntities | null
}

/** All connections in a project, or null if the user doesn't own it. */
export async function getConnectionsByProject(
  projectId: string,
  userId: string
): Promise<LayerConnectionWithEntities[] | null> {
  if (!(await ownsProject(projectId, userId))) return null

  const connections = await prisma.layerConnection.findMany({
    where: { projectId },
    include: connectionInclude,
    orderBy: { createdAt: 'asc' },
  })

  return connections as LayerConnectionWithEntities[]
}
