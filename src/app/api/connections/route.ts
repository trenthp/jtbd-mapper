import { NextRequest, NextResponse } from 'next/server'
import { createConnection, getConnectionsByProject, validateConnection } from '@/lib/api/connections'
import { ConnectionType, ConnectionStrength } from '@prisma/client'
import { currentUserId, unauthorized, notFound } from '@/lib/api/session'

export async function GET(request: NextRequest) {
  try {
    const userId = await currentUserId()
    if (!userId) return unauthorized()

    const { searchParams } = new URL(request.url)
    const projectId = searchParams.get('projectId')
    const entityId = searchParams.get('entityId')

    if (!projectId) {
      return NextResponse.json(
        { error: 'Project ID is required' },
        { status: 400 }
      )
    }

    const connections = await getConnectionsByProject(projectId, userId)
    if (!connections) return notFound('Project')

    // Filter by entity if specified
    const filteredConnections = entityId
      ? connections.filter(conn =>
          conn.fromEntityId === entityId || conn.toEntityId === entityId
        )
      : connections

    return NextResponse.json({ connections: filteredConnections })
  } catch (error) {
    console.error('Error fetching connections:', error)
    return NextResponse.json(
      { error: 'Failed to fetch connections' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const userId = await currentUserId()
    if (!userId) return unauthorized()

    const body = await request.json()
    const {
      id,
      projectId,
      fromEntityId,
      toEntityId,
      connectionType,
      strength,
      rationale
    } = body
    // Any `createdBy` in the body is ignored: it is always the signed-in user.

    if (!projectId || !fromEntityId || !toEntityId || !connectionType) {
      return NextResponse.json(
        { error: 'Missing required fields: projectId, fromEntityId, toEntityId, connectionType' },
        { status: 400 }
      )
    }

    // Validate connection type
    if (!Object.values(ConnectionType).includes(connectionType)) {
      return NextResponse.json(
        { error: 'Invalid connection type' },
        { status: 400 }
      )
    }

    // Validate strength if provided
    if (strength && !Object.values(ConnectionStrength).includes(strength)) {
      return NextResponse.json(
        { error: 'Invalid connection strength' },
        { status: 400 }
      )
    }

    // Validate the connection is allowed
    const validation = await validateConnection(userId, projectId, fromEntityId, toEntityId)
    if (!validation.valid) {
      if (validation.notFound) return notFound('Entity')
      return NextResponse.json(
        { error: validation.reason },
        { status: 400 }
      )
    }

    const connection = await createConnection(userId, {
      ...(typeof id === 'string' && { id }),
      projectId,
      fromEntityId,
      toEntityId,
      connectionType,
      strength: strength || 'MEDIUM',
      rationale
    })
    if (!connection) return notFound('Entity')

    return NextResponse.json({ connection }, { status: 201 })
  } catch (error) {
    console.error('Error creating connection:', error)
    return NextResponse.json(
      { error: 'Failed to create connection' },
      { status: 500 }
    )
  }
}