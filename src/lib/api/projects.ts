import { prisma } from '@/lib/prisma'
import { Project } from '@prisma/client'
import { isRecordNotFound } from '@/lib/api/errors'

export async function createProject(
  userId: string,
  data: { name: string; description?: string | null }
): Promise<Project> {
  return prisma.project.create({
    data: { name: data.name, description: data.description, ownerId: userId },
  })
}

/** Rename / re-describe a project. Returns null if the user doesn't own it. */
export async function updateProject(
  projectId: string,
  userId: string,
  data: { name?: string; description?: string | null }
): Promise<Project | null> {
  try {
    return await prisma.project.update({
      where: { id: projectId, ownerId: userId },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.description !== undefined && { description: data.description }),
      },
    })
  } catch (error) {
    if (isRecordNotFound(error)) return null
    throw error
  }
}

/** Returns false if the user doesn't own the project. */
export async function deleteProject(projectId: string, userId: string): Promise<boolean> {
  const { count } = await prisma.project.deleteMany({
    where: { id: projectId, ownerId: userId },
  })
  return count > 0
}

export async function getProject(projectId: string, userId: string): Promise<Project | null> {
  return prisma.project.findFirst({
    where: { id: projectId, ownerId: userId },
  })
}

/** True if the project exists and belongs to the user. */
export async function ownsProject(projectId: string, userId: string): Promise<boolean> {
  const count = await prisma.project.count({ where: { id: projectId, ownerId: userId } })
  return count > 0
}

export async function getAllProjects(userId: string): Promise<Project[]> {
  return prisma.project.findMany({
    where: { ownerId: userId },
    orderBy: { createdAt: 'desc' },
  })
}
