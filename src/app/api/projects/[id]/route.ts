import { NextRequest, NextResponse } from 'next/server'
import { getProject, updateProject, deleteProject } from '@/lib/api/projects'
import { currentUserId, unauthorized, notFound } from '@/lib/api/session'

type Params = { params: Promise<{ id: string }> }

export async function GET(_request: NextRequest, { params }: Params) {
  try {
    const userId = await currentUserId()
    if (!userId) return unauthorized()

    const { id } = await params
    const project = await getProject(id, userId)
    if (!project) return notFound('Project')

    return NextResponse.json({ project })
  } catch (error) {
    console.error('Error fetching project:', error)
    return NextResponse.json(
      { error: 'Failed to fetch project' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest, { params }: Params) {
  try {
    const userId = await currentUserId()
    if (!userId) return unauthorized()

    const { id } = await params
    const { name, description } = await request.json()

    if (name !== undefined && (typeof name !== 'string' || !name.trim())) {
      return NextResponse.json({ error: 'Project name cannot be empty' }, { status: 400 })
    }
    if (description !== undefined && description !== null && typeof description !== 'string') {
      return NextResponse.json({ error: 'Invalid description' }, { status: 400 })
    }

    // Only name and description are editable (never id or owner).
    const project = await updateProject(id, userId, { name, description })
    if (!project) return notFound('Project')

    return NextResponse.json({ project })
  } catch (error) {
    console.error('Error updating project:', error)
    return NextResponse.json(
      { error: 'Failed to update project' },
      { status: 500 }
    )
  }
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  try {
    const userId = await currentUserId()
    if (!userId) return unauthorized()

    const { id } = await params
    if (!(await deleteProject(id, userId))) return notFound('Project')

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting project:', error)
    return NextResponse.json(
      { error: 'Failed to delete project' },
      { status: 500 }
    )
  }
}
