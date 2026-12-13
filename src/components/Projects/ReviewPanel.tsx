'use client'

import { useMemo, useState } from 'react'
import { ArrowDownRight, Check, Crosshair } from 'lucide-react'
import { useEntityStore } from '@/stores/entityStore'
import { useCanvasStore } from '@/stores/canvasStore'
import { markReviewed } from '@/lib/commands'
import { EntityWithRelations } from '@/lib/types'
import { downstreamOf } from '@/lib/impact'
import { LayerChip } from '@/components/Marketing/LayerChip'
import { FlagMark, sectionHeading } from '@/components/Workspace/chrome'

interface ReviewPanelProps {
  onNavigateToEntity: (entityId: string) => void
}

function formatType(type: string) {
  return type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

/**
 * Entities flagged for review after an upstream change, plus a live
 * "what depends on this?" list for the currently selected entity.
 */
export function ReviewPanel({ onNavigateToEntity }: ReviewPanelProps) {
  const entities = useEntityStore(s => s.entities)
  const connections = useEntityStore(s => s.connections)
  const statuses = useEntityStore(s => s.reconciliationStates)
  const selected = useCanvasStore(s => s.selectionState.selectedEntities)
  const [busyId, setBusyId] = useState<string | null>(null)

  const flagged = useMemo(() =>
    Array.from(statuses.values())
      .map(status => ({ status, entity: entities.get(status.entityId), trigger: status.triggeredBy ? entities.get(status.triggeredBy) : undefined }))
      .filter((f): f is typeof f & { entity: EntityWithRelations } => !!f.entity)
      .sort((a, b) => new Date(b.status.triggeredAt).getTime() - new Date(a.status.triggeredAt).getTime()),
    [statuses, entities]
  )

  // Downstream of the single selected entity, computed client-side from the store
  const selectedId = selected.size === 1 ? Array.from(selected)[0] : null
  const selectedEntity = selectedId ? entities.get(selectedId) : undefined
  const downstream = useMemo(() => {
    if (!selectedId) return []
    return downstreamOf(selectedId, Array.from(connections.values()))
      .map(id => entities.get(id))
      .filter((e): e is EntityWithRelations => !!e)
  }, [selectedId, connections, entities])

  const handleReviewed = async (entityId: string) => {
    setBusyId(entityId)
    try {
      await markReviewed(entityId)
    } catch (error) {
      console.error('Failed to mark reviewed:', error)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="p-4 space-y-6">
      <section>
        <h3 className={`${sectionHeading} mb-1`}>Needs review</h3>
        <p className="text-sm text-ink-soft mb-3">
          Cards built on something that changed since they were last checked.
        </p>

        {flagged.length === 0 ? (
          <div className="flex items-center gap-2 text-sm font-medium text-ink border-2 border-ink bg-paper p-3">
            <Check className="h-4 w-4" aria-hidden="true" />
            Everything is in sync
          </div>
        ) : (
          <ul className="space-y-3">
            {flagged.map(({ status, entity, trigger }) => (
              <li key={entity.id} className="border-2 border-ink bg-white">
                <div className="flex items-start gap-2 p-3">
                  <FlagMark className="mt-1" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-ink truncate">{entity.title}</div>
                    <div className="mt-1 flex items-center gap-1.5">
                      <LayerChip layer={entity.layer} />
                      <span className="mono-label text-ink-soft truncate">{formatType(entity.type)}</span>
                    </div>
                    <div className="text-sm text-ink-soft mt-1.5">
                      {trigger ? <><strong className="text-ink">{trigger.title}</strong> changed</> : status.reason.replace(/^"(.*)" was deleted$/, 'Connected "$1" was deleted')}
                    </div>
                  </div>
                </div>
                <div className="flex border-t-2 border-ink">
                  <button
                    onClick={() => onNavigateToEntity(entity.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 h-10 text-sm font-medium text-ink hover:bg-ink hover:text-paper"
                  >
                    <Crosshair className="h-3.5 w-3.5" aria-hidden="true" /> Go to
                  </button>
                  <button
                    onClick={() => handleReviewed(entity.id)}
                    disabled={busyId === entity.id}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 h-10 text-sm font-bold border-l-2 border-ink bg-ink text-paper hover:bg-paper hover:text-ink disabled:opacity-50"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" /> Reviewed
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h3 className={`${sectionHeading} mb-1`}>Built on the selection</h3>
        {!selectedEntity ? (
          <p className="text-sm text-ink-soft">Select one card to see what a change to it would flag.</p>
        ) : downstream.length === 0 ? (
          <p className="text-sm text-ink-soft">
            Nothing above <strong className="text-ink">{selectedEntity.title}</strong> is connected to it yet.
          </p>
        ) : (
          <>
            <p className="text-sm text-ink-soft mb-2">
              Changing <strong className="text-ink">{selectedEntity.title}</strong> will flag {downstream.length}{' '}
              {downstream.length === 1 ? 'entity' : 'entities'}:
            </p>
            <ul className="space-y-0.5">
              {downstream.map(e => (
                <li key={e.id}>
                  <button
                    onClick={() => onNavigateToEntity(e.id)}
                    className="w-full flex items-center gap-2 text-left text-sm px-2 py-1.5 hover:bg-paper"
                  >
                    <ArrowDownRight className="h-3.5 w-3.5 text-ink-soft shrink-0" aria-hidden="true" />
                    <span className="truncate flex-1">{e.title}</span>
                    <LayerChip layer={e.layer} />
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  )
}
