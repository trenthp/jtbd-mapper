import { NextRequest, NextResponse } from 'next/server'
import { createProject, getAllProjects } from '@/lib/api/projects'
import { currentUserId, unauthorized } from '@/lib/api/session'

export async function GET() {
  try {
    const userId = await currentUserId()
    if (!userId) return unauthorized()

    const projects = await getAllProjects(userId)
    return NextResponse.json({ projects })
  } catch (error) {
    console.error('Error fetching projects:', error)
    return NextResponse.json(
      { error: 'Failed to fetch projects' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const userId = await currentUserId()
    if (!userId) return unauthorized()

    const body = await request.json()
    const { name, description } = body

    if (!name || typeof name !== 'string') {
      return NextResponse.json(
        { error: 'Project name is required' },
        { status: 400 }
      )
    }

    const project = await createProject(userId, {
      name,
      description: typeof description === 'string' ? description : undefined,
    })

    return NextResponse.json({ project }, { status: 201 })
  } catch (error) {
    console.error('Error creating project:', error)
    return NextResponse.json(
      { error: 'Failed to create project' },
      { status: 500 }
    )
  }
}
