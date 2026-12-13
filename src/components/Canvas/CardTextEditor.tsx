'use client'

import { RefObject, useEffect, useLayoutEffect, useReducer, useRef } from 'react'
import Konva from 'konva'
import { EntityWithRelations } from '@/lib/types'
import { cardLayout, cardFontFamily, BODY_FONT, TITLE_FONT } from '@/lib/canvas/cardLayout'
import { INK, INK_SOFT } from './palette'
import type { CardTextField } from './EntityNode'

interface CardTextEditorProps {
  stageRef: RefObject<Konva.Stage | null>
  entity: EntityWithRelations
  field: CardTextField
  value: string
  onChange: (value: string) => void
  onCommit: () => void
  onCancel: () => void
}

/** Mobile Safari zooms the page when focusing text smaller than this. */
const MIN_INPUT_FONT_PX = 16

/**
 * A textarea laid exactly over a card's title or description: same box, font,
 * size and line height as the Konva text (which is hidden meanwhile), scaled
 * and positioned with the stage so it tracks pan and zoom. The card itself
 * grows with the draft, and the textarea grows with it.
 *
 * Keys: Enter saves a title; Ctrl/Cmd+Enter saves a description (Enter and
 * Shift+Enter add a line); Esc cancels; blur saves.
 */
export function CardTextEditor({ stageRef, entity, field, value, onChange, onCommit, onCancel }: CardTextEditorProps) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const finished = useRef(false)
  const [, redraw] = useReducer((n: number) => n + 1, 0)

  // Follow the stage through pans, zoom tweens and pinches
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    stage.on('xChange.cardEditor yChange.cardEditor scaleXChange.cardEditor', redraw)
    return () => { stage.off('.cardEditor') }
  }, [stageRef])

  // Pressing anywhere else saves. Tapping the canvas doesn't reliably move
  // focus (mobile Safari keeps it), so blur explicitly.
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (e.target !== ref.current) ref.current?.blur()
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    return () => document.removeEventListener('pointerdown', onPointerDown, true)
  }, [])

  const font = field === 'title' ? TITLE_FONT : BODY_FONT
  const layout = cardLayout(
    { title: field === 'title' ? value : entity.title, description: field === 'description' ? value : entity.description },
    { forceDescription: field === 'description' },
  )
  const box = field === 'title' ? layout.title : layout.description!

  // Render at ≥16px and scale down, so focusing never zooms the page on iOS
  const k = Math.max(1, MIN_INPUT_FONT_PX / font.size)
  const stage = stageRef.current
  const zoom = stage?.scaleX() ?? 1
  const left = (stage?.x() ?? 0) + (entity.positionX + box.x) * zoom
  const top = (stage?.y() ?? 0) + (entity.positionY + box.y) * zoom

  // Take focus as soon as it mounts — synchronously, inside the gesture that opened it
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.focus({ preventScroll: true })
    if (field === 'title') el.select()
    else el.setSelectionRange(el.value.length, el.value.length)
  }, [field])

  // Grow with the text: at least the card's box, more if the browser wraps differently
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = '0px'
    el.style.height = `${Math.max(box.height * k, el.scrollHeight)}px`
  })

  const finish = (action: () => void) => {
    if (finished.current) return
    finished.current = true
    action()
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    e.stopPropagation()
    if (e.key === 'Escape') {
      e.preventDefault()
      finish(onCancel)
    } else if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      if (field === 'title' || e.ctrlKey || e.metaKey) {
        e.preventDefault()
        finish(onCommit)
      }
    }
  }

  return (
    <textarea
      ref={ref}
      value={value}
      onChange={e => onChange(e.target.value)}
      onKeyDown={handleKeyDown}
      onBlur={() => finish(onCommit)}
      aria-label={field === 'title' ? 'Card title' : 'Card description'}
      placeholder={field === 'title' ? 'Title' : 'Add a description…'}
      rows={1}
      spellCheck
      className="absolute z-10 block resize-none overflow-hidden border-0 bg-transparent p-0 m-0 outline-none placeholder:text-ink-faint"
      style={{
        left,
        top,
        width: box.width * k,
        transform: `scale(${zoom / k})`,
        transformOrigin: '0 0',
        fontFamily: cardFontFamily(font.family),
        fontSize: font.size * k,
        fontWeight: font.bold ? 700 : 400,
        lineHeight: font.lineHeight,
        letterSpacing: 'normal',
        color: field === 'title' ? INK : INK_SOFT,
        whiteSpace: 'pre-wrap',
        overflowWrap: 'break-word',
      }}
    />
  )
}
