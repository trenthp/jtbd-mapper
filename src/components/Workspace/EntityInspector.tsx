'use client'

import { useEffect, useMemo, useState } from 'react'
import { ArrowDownRight, ArrowLeft, ArrowRight, Check, Plus, Trash2, X } from 'lucide-react'
import { useEntityStore, selectUntracedIds } from '@/stores/entityStore'
import { useCanvasStore } from '@/stores/canvasStore'
import { updateEntity, deleteSelection, markReviewed } from '@/lib/commands'
import { downstreamOf } from '@/lib/impact'
import { typeDef, typesForLayer, ENTITY_STATUSES, FieldDef, formatTypeName, STICKY } from '@/lib/entityTypes'
import { EntityWithRelations } from '@/lib/types'
import { LayerChip } from '@/components/Marketing/LayerChip'
import { FlagMark, fieldClass as input, fieldLabel as label, sectionHeading } from './chrome'

interface EntityInspectorProps {
  entity: EntityWithRelations
  onNavigateToEntity: (entityId: string) => void
}

/** A text-ish field that commits on blur (or Enter for single-line) and reverts on Escape. */
function CommitField({
  value, onCommit, multiline, placeholder, rows = 3,
}: { value: string; onCommit: (v: string) => void; multiline?: boolean; placeholder?: string; rows?: number }) {
  const [draft, setDraft] = useState(value)
  useEffect(() => setDraft(value), [value])
  const commit = () => { if (draft !== value) onCommit(draft) }
  const common = {
    value: draft,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setDraft(e.target.value),
    onBlur: commit,
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') { setDraft(value); (e.target as HTMLElement).blur() }
      if (e.key === 'Enter' && (!multiline || e.ctrlKey || e.metaKey)) { e.preventDefault(); (e.target as HTMLElement).blur() }
    },
    placeholder,
    className: input,
  }
  return multiline ? <textarea rows={rows} {...common} /> : <input type="text" {...common} />
}

function tagsToString(tags: unknown): string {
  if (Array.isArray(tags)) return tags.filter(t => typeof t === 'string').join(', ')
  if (typeof tags === 'string') return tags
  return ''
}

function hasValue(v: unknown): boolean {
  if (Array.isArray(v)) return v.length > 0
  return v !== undefined && v !== null && v !== ''
}

function listToString(v: unknown): string {
  return Array.isArray(v) ? v.filter(x => typeof x === 'string').join('\n') : ''
}

export function EntityInspector({ entity, onNavigateToEntity }: EntityInspectorProps) {
  const entities = useEntityStore(s => s.entities)
  const connections = useEntityStore(s => s.connections)
  const status = useEntityStore(s => s.reconciliationStates.get(entity.id))
  const isUntraced = useEntityStore(s => selectUntracedIds(s).has(entity.id))
  const selectConnection = useCanvasStore(s => s.selectConnection)
  const clearSelection = useCanvasStore(s => s.clearSelection)
  const [busy, setBusy] = useState(false)
  // Optional fields the user has added but not filled in yet
  const [added, setAdded] = useState<Set<string>>(new Set())

  const def = typeDef(entity.type)
  const data = (entity.data && typeof entity.data === 'object' && !Array.isArray(entity.data) ? entity.data : {}) as Record<string, unknown>

  const save = async (patch: Partial<EntityWithRelations>) => {
    try { await updateEntity(entity.id, patch) } catch (error) { console.error('Failed to save entity:', error) }
  }
  const saveData = (key: string, value: unknown) => save({ data: { ...data, [key]: value } as EntityWithRelations['data'] })
  const removeField = (key: string) => {
    setAdded(s => { const n = new Set(s); n.delete(key); return n })
    if (key in data) {
      const rest = { ...data }
      delete rest[key]
      save({ data: rest as EntityWithRelations['data'] })
    }
  }

  const shownFields = def.fields.filter(f => hasValue(data[f.key]) || added.has(f.key))
  const availableFields = def.fields.filter(f => !shownFields.includes(f))
  const layerTypes = typesForLayer(entity.layer)

  const links = useMemo(() =>
    Array.from(connections.values())
      .filter(c => c.fromEntityId === entity.id || c.toEntityId === entity.id)
      .map(c => {
        const outgoing = c.fromEntityId === entity.id
        const otherId = outgoing ? c.toEntityId : c.fromEntityId
        return { c, outgoing, other: entities.get(otherId) }
      }),
    [connections, entities, entity.id]
  )

  const downstream = useMemo(() =>
    downstreamOf(entity.id, Array.from(connections.values()))
      .map(id => entities.get(id))
      .filter((e): e is EntityWithRelations => !!e),
    [connections, entities, entity.id]
  )

  const trigger = status?.triggeredBy ? entities.get(status.triggeredBy) : undefined

  const handleDelete = async () => {
    if (!window.confirm(`Delete "${entity.title}"? Connected entities will be flagged for review.`)) return
    setBusy(true)
    try { await deleteSelection([entity.id]); clearSelection() } finally { setBusy(false) }
  }

  const renderField = (f: FieldDef) => {
    const v = data[f.key]
    switch (f.kind) {
      case 'select':
        return (
          <select value={typeof v === 'string' ? v : ''} onChange={e => saveData(f.key, e.target.value)} className={input}>
            <option value="">—</option>
            {f.options!.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        )
      case 'list':
        return (
          <CommitField
            multiline
            rows={3}
            value={listToString(v)}
            placeholder={f.placeholder ?? 'One per line'}
            onCommit={s => saveData(f.key, s.split('\n').map(x => x.trim()).filter(Boolean))}
          />
        )
      case 'textarea':
        return <CommitField multiline value={typeof v === 'string' ? v : ''} placeholder={f.placeholder} onCommit={s => saveData(f.key, s)} />
      default:
        return <CommitField value={typeof v === 'string' ? v : ''} placeholder={f.placeholder} onCommit={s => saveData(f.key, s)} />
    }
  }

  return (
    <div className="space-y-5 p-4">
      {status && (
        <div className="border-2 border-ink bg-flag p-3">
          <div className="flex items-start gap-2">
            <FlagMark className="mt-0.5 bg-white" />
            <div className="text-sm text-ink flex-1">
              {trigger
                ? <><button className="font-bold underline underline-offset-2" onClick={() => onNavigateToEntity(trigger.id)}>{trigger.title}</button> changed, and this is built on it. Check it still holds.</>
                : status.reason.replace(/^"(.*)" was deleted$/, 'Connected "$1" was deleted. Check this still holds.')}
            </div>
          </div>
          <button
            onClick={async () => { setBusy(true); try { await markReviewed(entity.id) } finally { setBusy(false) } }}
            disabled={busy}
            className="btn btn-primary mt-3 h-10 w-full px-3 text-sm"
          >
            <Check className="h-4 w-4" aria-hidden="true" /> Mark reviewed
          </button>
        </div>
      )}

      {isUntraced && (
        // Dashed ink, like the card's border when untraced
        <p className="border-2 border-dashed border-ink px-3 py-2 text-sm text-ink">
          <strong>Untraced:</strong> nothing connects this down to the foundation.
        </p>
      )}

      <section className="space-y-3">
        <div>
          <label className={label}>Title</label>
          <CommitField value={entity.title} onCommit={title => { if (title.trim()) save({ title: title.trim() }) }} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className={label}>Type</label>
            <select value={entity.type} onChange={e => { setAdded(new Set()); save({ type: e.target.value }) }} className={input}>
              <option value={STICKY.type}>{STICKY.name}</option>
              {entity.type !== STICKY.type && !layerTypes.some(t => t.type === entity.type) && (
                <option value={entity.type}>{formatTypeName(entity.type)}</option>
              )}
              {layerTypes.map(t => <option key={t.type} value={t.type}>{t.name}</option>)}
            </select>
          </div>
          <div>
            <label className={label}>Status</label>
            <select value={entity.status} onChange={e => save({ status: e.target.value as EntityWithRelations['status'] })} className={input}>
              {ENTITY_STATUSES.map(s => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className={label}>Description</label>
          <CommitField multiline value={entity.description ?? ''} placeholder="What is this and why does it matter?" onCommit={d => save({ description: d })} />
        </div>
        <div>
          <label className={label}>Tags</label>
          <CommitField
            value={tagsToString(entity.tags)}
            placeholder="comma, separated"
            onCommit={s => save({ tags: s.split(',').map(t => t.trim()).filter(Boolean) })}
          />
        </div>
      </section>

      {def.fields.length > 0 && (
        <section className="space-y-3">
          <h3 className={sectionHeading}>
            <def.icon className="h-3.5 w-3.5" aria-hidden="true" /> {def.name} details
          </h3>
          {shownFields.map(f => (
            <div key={f.key}>
              <div className="flex items-center justify-between">
                <label className={label}>{f.label}</label>
                <button
                  onClick={() => removeField(f.key)}
                  className="-mt-1 p-1 text-ink-soft hover:bg-ink hover:text-paper"
                  title={`Remove ${f.label.toLowerCase()}`}
                  aria-label={`Remove ${f.label}`}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              {renderField(f)}
            </div>
          ))}
          {availableFields.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {availableFields.map(f => (
                <button
                  key={f.key}
                  onClick={() => setAdded(s => new Set(s).add(f.key))}
                  className="inline-flex items-center gap-1 h-8 px-2 text-xs font-medium text-ink border-2 border-dashed border-ink hover:border-solid hover:bg-ink hover:text-paper"
                >
                  <Plus className="h-3 w-3" aria-hidden="true" /> {f.label}
                </button>
              ))}
            </div>
          )}
        </section>
      )}
      {entity.type === STICKY.type && layerTypes.length > 0 && (
        <p className="text-sm text-ink-soft">Choose a type above to add its fields.</p>
      )}

      <section>
        <h3 className={`${sectionHeading} mb-2`}>
          Connections <span className="tabular-nums">({links.length})</span>
        </h3>
        {links.length === 0 ? (
          <p className="text-sm text-ink-soft">Not connected yet. Use the Connect tool and tap two entities.</p>
        ) : (
          <ul className="space-y-1">
            {links.map(({ c, outgoing, other }) => (
              <li key={c.id} className="flex items-center gap-1 text-sm">
                <button
                  onClick={() => selectConnection(c.id, false)}
                  className="shrink-0 inline-flex items-center gap-1 px-1.5 py-1 font-mono text-[11px] uppercase tracking-[0.06em] text-ink-soft hover:bg-ink hover:text-paper"
                  title="Edit connection"
                >
                  {outgoing ? <ArrowRight className="h-3.5 w-3.5" /> : <ArrowLeft className="h-3.5 w-3.5" />}
                  {c.connectionType.toLowerCase().replace('_', ' ')}
                </button>
                <button
                  onClick={() => other && onNavigateToEntity(other.id)}
                  className="flex-1 min-w-0 flex items-center gap-1.5 text-left px-1.5 py-1 hover:bg-paper text-ink"
                >
                  <span className="truncate flex-1">{other?.title ?? '(missing)'}</span>
                  {other && <LayerChip layer={other.layer} />}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {downstream.length > 0 && (
        <section>
          <h3 className={`${sectionHeading} mb-1`}>Built on this</h3>
          <p className="text-sm text-ink-soft mb-2">Changing this flags {downstream.length} {downstream.length === 1 ? 'entity' : 'entities'}:</p>
          <ul className="space-y-0.5">
            {downstream.map(e => (
              <li key={e.id}>
                <button onClick={() => onNavigateToEntity(e.id)} className="w-full flex items-center gap-2 text-left text-sm px-1.5 py-1 hover:bg-paper">
                  <ArrowDownRight className="h-3.5 w-3.5 text-ink-soft shrink-0" aria-hidden="true" />
                  <span className="truncate flex-1">{e.title}</span>
                  <LayerChip layer={e.layer} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="pt-4 border-t-2 border-ink">
        <button
          onClick={handleDelete}
          disabled={busy}
          className="btn btn-danger h-11 lg:h-10 w-full px-3 text-sm"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete entity
        </button>
      </section>
    </div>
  )
}
