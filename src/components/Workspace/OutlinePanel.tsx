'use client'

import { useMemo, useState } from 'react'
import { Search, X } from 'lucide-react'
import { useEntityStore } from '@/stores/entityStore'
import { useCanvasStore } from '@/stores/canvasStore'
import { typeDef, typesForLayer, layerDef } from '@/lib/entityTypes'
import { EntityWithRelations } from '@/lib/types'
import { LayerChip } from '@/components/Marketing/LayerChip'
import { FlagMark, iconBtn, sectionHeading } from './chrome'

interface OutlinePanelProps {
  onNavigateToEntity: (entityId: string) => void
  onClose?: () => void
}

/** Searchable list of entities: the current layer by default, all layers while searching. */
export function OutlinePanel({ onNavigateToEntity, onClose }: OutlinePanelProps) {
  const entities = useEntityStore(s => s.entities)
  const flagged = useEntityStore(s => s.reconciliationStates)
  const currentLayer = useCanvasStore(s => s.currentLayer)
  const selected = useCanvasStore(s => s.selectionState.selectedEntities)
  const [query, setQuery] = useState('')

  const q = query.trim().toLowerCase()
  const searching = q.length > 0

  const groups = useMemo(() => {
    const all = Array.from(entities.values())
    const visible = searching
      ? all.filter(e => e.title.toLowerCase().includes(q) || (e.description ?? '').toLowerCase().includes(q))
      : all.filter(e => e.layer === currentLayer)
    const byType = new Map<string, EntityWithRelations[]>()
    visible.forEach(e => byType.set(e.type, [...(byType.get(e.type) ?? []), e]))
    // Known types first in their defined order, then anything else
    const order = [...typesForLayer(currentLayer).map(t => t.type), ...Array.from(byType.keys())]
    const seen = new Set<string>()
    return order
      .filter(t => byType.has(t) && !seen.has(t) && seen.add(t))
      .map(t => ({ def: typeDef(t), items: byType.get(t)!.sort((a, b) => a.title.localeCompare(b.title)) }))
  }, [entities, currentLayer, q, searching])

  const total = groups.reduce((n, g) => n + g.items.length, 0)

  return (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b-2 border-ink flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-soft" aria-hidden="true" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search all layers…"
            aria-label="Search all layers"
            className="field h-10 pl-8 pr-9 text-sm"
          />
          {query && (
            <button onClick={() => setQuery('')} className="absolute right-1 top-1/2 -translate-y-1/2 p-1.5 text-ink hover:bg-ink hover:text-paper" aria-label="Clear search">
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        {onClose && (
          <button onClick={onClose} className={`lg:hidden ${iconBtn()}`} aria-label="Close outline">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <div className="px-3 py-2 mono-label text-ink-soft border-b border-rule">
        {searching
          ? `${total} ${total === 1 ? 'match' : 'matches'} across all layers`
          : `${layerDef(currentLayer).name} · ${total} ${total === 1 ? 'entity' : 'entities'}`}
      </div>

      <div className="flex-1 overflow-y-auto">
        {total === 0 ? (
          <div className="p-6 text-center text-sm text-ink-soft">
            {searching ? 'Nothing matches.' : 'Nothing on this layer yet. Use Add in the toolbar to create one.'}
          </div>
        ) : (
          groups.map(({ def, items }) => (
            <div key={def.type} className="py-1">
              <div className={`px-3 py-1.5 ${sectionHeading}`}>
                <def.icon className="h-3.5 w-3.5" aria-hidden="true" />
                {def.name}
                <span className="tabular-nums">({items.length})</span>
              </div>
              <ul>
                {items.map(e => {
                  const isSelected = selected.has(e.id)
                  const isFlagged = flagged.has(e.id)
                  return (
                    <li key={e.id}>
                      <button
                        onClick={() => onNavigateToEntity(e.id)}
                        className={`w-full flex items-center gap-2 px-3 py-2 lg:py-1.5 text-sm text-left ${
                          isSelected ? 'bg-ink text-paper font-medium' : 'text-ink hover:bg-paper'
                        }`}
                        aria-current={isSelected || undefined}
                      >
                        <span className="truncate flex-1">{e.title}</span>
                        {isFlagged && <FlagMark />}
                        {searching && <LayerChip layer={e.layer} />}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
