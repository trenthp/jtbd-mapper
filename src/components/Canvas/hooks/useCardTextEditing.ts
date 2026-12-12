import { useCallback, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useEntityStore } from '@/stores/entityStore'
import { updateEntity as updateEntityCommand } from '@/lib/commands'
import type { CardTextField } from '../EntityNode'

export interface CardTextEdit {
  entityId: string
  field: CardTextField
  value: string
  /** Stored value when editing began; nothing is saved if unchanged. */
  original: string
}

export interface CardTextDraft {
  entityId: string
  field: CardTextField
  value: string
}

/** Normalise edited text before saving: titles are one line, both are trimmed. */
export function normaliseCardText(field: CardTextField, value: string): string {
  return field === 'title' ? value.replace(/\s*\n\s*/g, ' ').trim() : value.trim()
}

/**
 * In-place editing of a card's title or description. Holds the draft while
 * the overlay is open and, after committing, until the undoable save lands —
 * so the card shows the new text immediately rather than flashing the old.
 */
export function useCardTextEditing() {
  const [edit, setEdit] = useState<CardTextEdit | null>(null)
  const [saving, setSaving] = useState<CardTextDraft | null>(null)
  // Source of truth for commit/cancel, which can race (Enter, then blur on unmount)
  const editRef = useRef<CardTextEdit | null>(null)

  const set = useCallback((next: CardTextEdit | null) => {
    editRef.current = next
    setEdit(next)
  }, [])

  const start = useCallback((entityId: string, field: CardTextField) => {
    const entity = useEntityStore.getState().entities.get(entityId)
    if (!entity) return
    const value = field === 'title' ? entity.title : (entity.description ?? '')
    // Render the overlay synchronously so it can take focus inside the
    // double-tap gesture (mobile browsers only show the keyboard then).
    flushSync(() => set({ entityId, field, value, original: value }))
  }, [set])

  const change = useCallback((value: string) => {
    if (editRef.current) set({ ...editRef.current, value })
  }, [set])

  const cancel = useCallback(() => set(null), [set])

  const commit = useCallback(() => {
    const e = editRef.current
    if (!e) return
    set(null)
    const value = normaliseCardText(e.field, e.value)
    if (e.field === 'title' && value === '') return // a card needs a title
    if (value === normaliseCardText(e.field, e.original)) return

    const draft = { entityId: e.entityId, field: e.field, value }
    setSaving(draft)
    updateEntityCommand(e.entityId, { [e.field]: value })
      .catch(error => {
        console.error('Failed to update entity:', error)
        alert('Failed to save your edit. Please try again.')
      })
      .finally(() => setSaving(s => (s === draft ? null : s)))
  }, [set])

  // Drop the edit if its entity goes away (deleted elsewhere, undo of a create)
  useEffect(() => useEntityStore.subscribe(state => {
    const e = editRef.current
    if (e && !state.entities.has(e.entityId)) set(null)
  }), [set])

  /** Text to draw on a card in place of its stored value, if any. */
  const draftFor = useCallback((entityId: string): CardTextDraft | null => {
    if (edit?.entityId === entityId) return edit
    if (saving?.entityId === entityId) return saving
    return null
  }, [edit, saving])

  return { edit, start, change, commit, cancel, draftFor }
}
