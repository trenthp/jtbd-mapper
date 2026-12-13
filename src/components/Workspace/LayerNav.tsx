'use client'

import { useEffect, useRef, useState } from 'react'
import { Layers, PanelLeft, Eye, EyeOff, Check } from 'lucide-react'
import { FOUNDATION_LAYER_ID, LAYERS, LAYERS_TOP_DOWN } from '@/lib/entityTypes'
import { useCanvasStore } from '@/stores/canvasStore'
import { useEntityStore } from '@/stores/entityStore'
import { useUIStore } from '@/stores/uiStore'
import { LayerChip } from '@/components/Marketing/LayerChip'
import { FlagCount, floatingPanel, iconBtn } from './chrome'

/**
 * Floating layer navigation, top-left of the canvas. Collapsed: the current
 * layer plus an expand toggle, with the outline toggle beneath. Expanded: all
 * layers as a stack (layer 4 at the top, the foundation at the bottom) and
 * the other-layers visibility switch.
 */
export function LayerNav() {
  const currentLayer = useCanvasStore(s => s.currentLayer)
  const setCurrentLayer = useCanvasStore(s => s.setCurrentLayer)
  const showOthers = useCanvasStore(s => s.showOtherLayers)
  const setShowOthers = useCanvasStore(s => s.setShowOtherLayers)
  const entities = useEntityStore(s => s.entities)
  const flagged = useEntityStore(s => s.reconciliationStates)
  const outlineOpen = useUIStore(s => s.outlineOpen)
  const toggleOutline = useUIStore(s => s.toggleOutline)

  const [expanded, setExpanded] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!expanded) return
    const close = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setExpanded(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [expanded])

  const counts = new Map<number, number>()
  const flags = new Map<number, number>()
  entities.forEach(e => {
    counts.set(e.layer, (counts.get(e.layer) ?? 0) + 1)
    if (flagged.has(e.id)) flags.set(e.layer, (flags.get(e.layer) ?? 0) + 1)
  })

  const current = LAYERS.find(l => l.id === currentLayer) ?? LAYERS[0]
  const pick = (id: number) => { setCurrentLayer(id); setExpanded(false) }

  return (
    <div ref={ref} className="absolute left-3 top-3 z-20 flex flex-col items-start gap-2 max-w-[calc(100%-1.5rem)] pointer-events-none [&>*]:pointer-events-auto">
      <div className={`${floatingPanel} w-64 max-w-full`}>
        {/* Current layer + expand toggle */}
        <div className="flex items-center">
          <button
            onClick={() => setExpanded(o => !o)}
            className="flex-1 min-w-0 inline-flex items-center gap-2 h-11 lg:h-10 px-2 text-sm font-bold text-ink hover:bg-paper text-left"
            title="Switch layer"
            aria-expanded={expanded}
          >
            <LayerChip layer={current} />
            <span className="truncate flex-1">{current.name}</span>
            <LayerBadges count={counts.get(current.id) ?? 0} flagged={flags.get(current.id) ?? 0} />
          </button>
          <button
            onClick={() => setExpanded(o => !o)}
            className={`${iconBtn(expanded)} border-l-2 border-ink`}
            title={expanded ? 'Collapse layers' : 'Show all layers'}
            aria-label="Toggle layer list"
            aria-expanded={expanded}
          >
            <Layers className="h-5 w-5" />
          </button>
        </div>

        {expanded && (
          <div className="border-t-2 border-ink" role="listbox" aria-label="Layer, top to bottom">
            {LAYERS_TOP_DOWN.map(layer => {
              const active = layer.id === currentLayer
              const foundation = layer.id === FOUNDATION_LAYER_ID
              return (
                <button
                  key={layer.id}
                  role="option"
                  aria-selected={active}
                  onClick={() => pick(layer.id)}
                  className={`w-full flex items-center gap-2 min-h-11 lg:min-h-10 px-2 py-1 text-sm text-left ${
                    foundation ? 'border-t-2 border-ink' : ''
                  } ${active ? 'bg-ink text-paper font-bold' : 'text-ink hover:bg-paper'}`}
                  title={layer.blurb}
                >
                  <LayerChip layer={layer} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{layer.name}</span>
                    {foundation && <span className={`mono-label block ${active ? 'text-paper' : 'text-ink-soft'}`}>Foundation</span>}
                  </span>
                  <LayerBadges count={counts.get(layer.id) ?? 0} flagged={flags.get(layer.id) ?? 0} inverted={active} />
                  {active && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
                </button>
              )
            })}

            <button
              onClick={() => setShowOthers(!showOthers)}
              className="w-full inline-flex items-center gap-2 h-11 lg:h-10 px-2 border-t-2 border-ink text-sm text-ink hover:bg-paper text-left"
              aria-pressed={showOthers}
              title="Show the other layers faded behind this one"
            >
              {showOthers ? <Eye className="h-4 w-4 shrink-0" /> : <EyeOff className="h-4 w-4 shrink-0 text-ink-soft" />}
              <span className="flex-1">Other layers</span>
              <span className="mono-label text-ink-soft">{showOthers ? 'Shown' : 'Hidden'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Outline toggle, beneath the layer control */}
      <div className={floatingPanel}>
        <button
          onClick={toggleOutline}
          className={iconBtn(outlineOpen)}
          title="Toggle outline"
          aria-label="Toggle outline"
          aria-pressed={outlineOpen}
        >
          <PanelLeft className="h-5 w-5" />
        </button>
      </div>
    </div>
  )
}

function LayerBadges({ count, flagged, inverted = false }: { count: number; flagged: number; inverted?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1 shrink-0">
      <span className={`font-mono text-xs tabular-nums ${inverted ? 'text-paper' : 'text-ink-soft'}`} title={`${count} on this layer`}>{count}</span>
      {flagged > 0 && <FlagCount count={flagged} />}
    </span>
  )
}
