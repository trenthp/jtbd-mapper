'use client'

import { useState, useEffect, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Project } from '@prisma/client'
import { Trash2 } from 'lucide-react'
import { EntityWithRelations, LayerConnectionWithEntities } from '@/lib/types'
import { createEntity, createConnection } from '@/lib/commands'
import { useEntityStore } from '@/stores/entityStore'
import { typeDef } from '@/lib/entityTypes'
import { useCanvasStore } from '@/stores/canvasStore'
import { useHistoryStore } from '@/stores/historyStore'
import { useUIStore } from '@/stores/uiStore'
import { ProjectCanvas } from '@/components/Projects/ProjectCanvas'
import { ProjectHeader } from '@/components/Workspace/ProjectHeader'
import { WorkspaceLayout } from '@/components/Workspace/WorkspaceLayout'
import { OnboardingCoach } from '@/components/Workspace/OnboardingCoach'

export default function ProjectPage() {
  const params = useParams()
  const router = useRouter()
  const projectId = params.id as string

  const [project, setProject] = useState<Project | null>(null)
  const [loading, setLoading] = useState(true)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const currentLayer = useCanvasStore(s => s.currentLayer)
  const setCurrentLayer = useCanvasStore(s => s.setCurrentLayer)

  const fetchProject = useCallback(async () => {
    try {
      const response = await fetch(`/api/projects/${projectId}`)
      const data = await response.json()
      setProject(data.project)
    } catch (error) {
      console.error('Error fetching project:', error)
    }
  }, [projectId])

  const fetchProjectData = useCallback(async () => {
    try {
      useEntityStore.getState().resetStore()
      useHistoryStore.getState().clear()
      useCanvasStore.getState().resetCanvas()
      useUIStore.getState().closeInspector()

      const [entitiesResponse, connectionsResponse] = await Promise.all([
        fetch(`/api/entities?projectId=${projectId}`),
        fetch(`/api/connections?projectId=${projectId}`),
      ])
      const entitiesData = await entitiesResponse.json()
      const connectionsData = await connectionsResponse.json()

      entitiesData.entities.forEach((entity: EntityWithRelations) => {
        useEntityStore.getState().addEntity(entity)
      })
      connectionsData.connections.forEach((connection: LayerConnectionWithEntities) => {
        useEntityStore.getState().addConnection(connection)
      })
    } catch (error) {
      console.error('Error fetching project data:', error)
    } finally {
      setLoading(false)
    }
  }, [projectId])

  useEffect(() => {
    if (projectId && projectId !== 'new') {
      fetchProject()
      fetchProjectData()
    } else if (projectId === 'new') {
      window.location.href = '/projects/new'
    }
  }, [projectId, fetchProject, fetchProjectData])

  const handleCreateEntity = async (type: string, position: { x: number; y: number }) => {
    try {
      const created = await createEntity({
        projectId,
        type,
        layer: currentLayer,
        title: `New ${typeDef(type).name.toLowerCase()}`,
        data: {},
        positionX: position.x,
        positionY: position.y,
      })
      const canvas = useCanvasStore.getState()
      canvas.setSelectionState({ selectedEntities: new Set([created.id]), selectedConnections: new Set() })
      canvas.requestTitleEdit(created.id)
    } catch (error) {
      console.error('Error creating entity:', error)
    }
  }

  const handleCreateConnection = async (fromEntityId: string, toEntityId: string) => {
    try {
      await createConnection({
        projectId,
        fromEntityId,
        toEntityId,
        connectionType: 'SUPPORTS',
      })
    } catch (error) {
      console.error('Error creating connection:', error)
    }
  }

  const handleNavigateToEntity = (entityId: string) => {
    const entity = useEntityStore.getState().entities.get(entityId)
    if (!entity) return
    const canvas = useCanvasStore.getState()
    setCurrentLayer(entity.layer)
    if (canvas.viewActions.panTo) canvas.viewActions.panTo(entity.positionX, entity.positionY)
    else canvas.panTo(entity.positionX, entity.positionY)
    canvas.setSelectionState({ selectedEntities: new Set([entityId]), selectedConnections: new Set() })
  }

  const handleExport = () => {
    if (!project) return
    const { entities, connections } = useEntityStore.getState()
    const payload = {
      project: { id: project.id, name: project.name, description: project.description },
      exportedAt: new Date().toISOString(),
      entities: Array.from(entities.values()),
      connections: Array.from(connections.values()),
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${project.name.replace(/[^\w-]+/g, '-').toLowerCase() || 'project'}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleDeleteProject = async () => {
    setIsDeleting(true)
    try {
      const response = await fetch(`/api/projects/${projectId}`, { method: 'DELETE' })
      if (!response.ok) throw new Error('Failed to delete project')
      router.push('/projects')
    } catch (error) {
      console.error('Error deleting project:', error)
      alert('Failed to delete project. Please try again.')
    } finally {
      setIsDeleting(false)
      setShowDeleteConfirm(false)
    }
  }

  if (loading) {
    return (
      <div className="h-dvh flex items-center justify-center bg-paper" role="status" aria-label="Loading project">
        <div className="h-10 w-10 animate-spin border-4 border-ink border-t-transparent" />
      </div>
    )
  }

  if (!project) {
    return (
      <div className="h-dvh flex items-center justify-center bg-paper px-4 text-ink">
        <div className="max-w-sm">
          <h1 className="font-display text-4xl leading-[0.98] font-black tracking-[-0.03em] mb-3">Project not found</h1>
          <p className="text-ink-soft mb-6">The project you&apos;re looking for doesn&apos;t exist, or isn&apos;t yours.</p>
          <button onClick={() => router.push('/projects')} className="btn btn-primary h-11 px-4 text-sm">Back to projects</button>
        </div>
      </div>
    )
  }

  return (
    <>
      <WorkspaceLayout
        onNavigateToEntity={handleNavigateToEntity}
        coach={<OnboardingCoach projectId={projectId} />}
        header={
          <ProjectHeader
            project={project}
            onProjectChange={setProject}
            onDeleteRequest={() => setShowDeleteConfirm(true)}
            onExport={handleExport}
          />
        }
        canvas={
          <ProjectCanvas
            currentLayer={currentLayer}
            onCreateEntity={handleCreateEntity}
            onCreateConnection={handleCreateConnection}
            onNavigateToEntity={handleNavigateToEntity}
          />
        }
      />

      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-ink/50 flex items-center justify-center z-50 p-4">
          <div role="alertdialog" aria-modal="true" aria-labelledby="delete-project-title" className="bg-white border-2 border-ink p-6 max-w-md w-full text-ink">
            <div className="flex items-center gap-3 mb-4">
              <div className="shrink-0 w-10 h-10 border-2 border-danger flex items-center justify-center">
                <Trash2 className="h-5 w-5 text-danger" aria-hidden="true" />
              </div>
              <div>
                <h3 id="delete-project-title" className="text-xl font-black tracking-[-0.01em]">Delete project</h3>
                <p className="mono-label text-ink-soft">This cannot be undone</p>
              </div>
            </div>
            <p className="text-ink-soft mb-6">
              Delete <strong className="text-ink">&quot;{project.name}&quot;</strong> and all of its entities and connections?
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                disabled={isDeleting}
                className="btn btn-secondary h-11 px-4 text-sm"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteProject}
                disabled={isDeleting}
                className="btn btn-danger-solid h-11 px-4 text-sm"
              >
                {isDeleting ? 'Deleting…' : 'Delete project'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
