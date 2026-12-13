'use client'

import { useEffect, useState } from 'react'
import { ArrowRight, Trash2 } from 'lucide-react'
import { useEntityStore } from '@/stores/entityStore'
import { useCanvasStore } from '@/stores/canvasStore'
import { updateConnection, deleteSelection } from '@/lib/commands'
import { CONNECTION_TYPES, CONNECTION_STRENGTHS } from '@/lib/entityTypes'
import { LayerConnectionWithEntities } from '@/lib/types'
import { ConnectionType, ConnectionStrength } from '@prisma/client'
import { LayerChip } from '@/components/Marketing/LayerChip'
import { fieldClass as input, fieldLabel as label } from './chrome'

interface ConnectionInspectorProps {
  connection: LayerConnectionWithEntities
  onNavigateToEntity: (entityId: string) => void
}

const TYPE_HELP: Record<string, string> = {
  SUPPORTS: 'The source helps achieve the target.',
  DERIVES_FROM: 'The source was derived from the target.',
  CONFLICTS_WITH: 'The two pull in different directions.',
  INFORMS: 'The source provides context for the target.',
}

export function ConnectionInspector({ connection, onNavigateToEntity }: ConnectionInspectorProps) {
  const entities = useEntityStore(s => s.entities)
  const clearSelection = useCanvasStore(s => s.clearSelection)
  const from = entities.get(connection.fromEntityId)
  const to = entities.get(connection.toEntityId)
  const [rationale, setRationale] = useState(connection.rationale ?? '')
  useEffect(() => setRationale(connection.rationale ?? ''), [connection.rationale])

  const save = async (patch: Partial<LayerConnectionWithEntities>) => {
    try { await updateConnection(connection.id, patch) } catch (error) { console.error('Failed to save connection:', error) }
  }

  const handleDelete = async () => {
    if (!window.confirm('Delete this connection?')) return
    await deleteSelection([], [connection.id])
    clearSelection()
  }

  const endpoint = (e: typeof from) => e ? (
    <button onClick={() => onNavigateToEntity(e.id)} className="flex-1 min-w-0 text-left px-2 py-1.5 border-2 border-ink bg-white hover:bg-paper">
      <div className="text-sm font-medium text-ink truncate">{e.title}</div>
      <LayerChip layer={e.layer} className="mt-1" />
    </button>
  ) : <div className="flex-1 text-sm text-ink-faint">(missing)</div>

  return (
    <div className="space-y-5 p-4">
      <section>
        <div className="flex items-center gap-2">
          {endpoint(from)}
          <ArrowRight className="h-4 w-4 text-ink shrink-0" aria-hidden="true" />
          {endpoint(to)}
        </div>
      </section>

      <section className="space-y-3">
        <div>
          <label className={label}>Relationship</label>
          <select value={connection.connectionType} onChange={e => save({ connectionType: e.target.value as ConnectionType })} className={input}>
            {CONNECTION_TYPES.map(t => <option key={t} value={t}>{t.toLowerCase().replace('_', ' ')}</option>)}
          </select>
          <p className="text-sm text-ink-soft mt-1">{TYPE_HELP[connection.connectionType]}</p>
        </div>
        <div>
          <label className={label}>Strength</label>
          <div className="flex border-2 border-ink" role="group" aria-label="Strength">
            {CONNECTION_STRENGTHS.map(s => (
              <button
                key={s}
                onClick={() => save({ strength: s as ConnectionStrength })}
                aria-pressed={connection.strength === s}
                className={`flex-1 h-10 lg:h-9 text-sm font-medium not-first:border-l-2 border-ink ${
                  connection.strength === s ? 'bg-ink text-paper' : 'bg-white text-ink hover:bg-paper'
                }`}
              >
                {s.charAt(0) + s.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className={label}>Rationale</label>
          <textarea
            rows={3}
            value={rationale}
            onChange={e => setRationale(e.target.value)}
            onBlur={() => { if (rationale !== (connection.rationale ?? '')) save({ rationale }) }}
            placeholder="Why does this link exist?"
            className={input}
          />
        </div>
      </section>

      <section className="pt-4 border-t-2 border-ink">
        <button onClick={handleDelete} className="btn btn-danger h-11 lg:h-10 w-full px-3 text-sm">
          <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete connection
        </button>
      </section>
    </div>
  )
}
