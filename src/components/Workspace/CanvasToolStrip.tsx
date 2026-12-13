'use client'

import { useEffect, useRef, useState } from 'react'
import { MousePointer2, Hand, Zap, Plus, ChevronUp, Grid3x3, Maximize2 } from 'lucide-react'
import { useCanvasStore } from '@/stores/canvasStore'
import { STICKY, typesForLayer, layerDef, EntityTypeDef } from '@/lib/entityTypes'
import { TONE } from '@/components/Marketing/brand'
import { ConnectStatus } from './ConnectStatus'
import { iconBtn, floatingPanel } from './chrome'

interface CanvasToolStripProps {
  /** Create an entity of `type` at the centre of the current view */
  onCreateEntity: (type: string) => void
}

/** Tool button: the chrome's square icon button, with room for a key hint. */
const btn = (active: boolean) => `relative ${iconBtn(active)}`

/** Keyboard hint in the button's corner (hidden on touch-sized screens). */
function Kbd({ k }: { k: string }) {
  return (
    <span aria-hidden className="pointer-events-none absolute bottom-0.5 right-1 hidden lg:block font-mono text-[9px] leading-none opacity-70">
      {k}
    </span>
  )
}

const divider = <div className="w-0.5 self-stretch bg-ink mx-0.5" />

/** Floating mode/view controls, bottom-centre of the canvas. */
export function CanvasToolStrip({ onCreateEntity }: CanvasToolStripProps) {
  const currentTool = useCanvasStore(s => s.currentTool)
  const connectionMode = useCanvasStore(s => s.connectionMode)
  const gridSettings = useCanvasStore(s => s.gridSettings)
  const currentLayer = useCanvasStore(s => s.currentLayer)
  const viewActions = useCanvasStore(s => s.viewActions)
  const setCurrentTool = useCanvasStore(s => s.setCurrentTool)
  const setConnectionMode = useCanvasStore(s => s.setConnectionMode)
  const setGridSettings = useCanvasStore(s => s.setGridSettings)

  const [typesOpen, setTypesOpen] = useState(false)
  const stripRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!typesOpen) return
    const close = (e: PointerEvent) => {
      if (!stripRef.current?.contains(e.target as Node)) setTypesOpen(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [typesOpen])

  const selectTool = () => {
    setConnectionMode({ isActive: false, fromEntityId: undefined })
    setCurrentTool({ type: 'select', cursor: 'default' })
  }
  const panTool = () => {
    setConnectionMode({ isActive: false, fromEntityId: undefined })
    setCurrentTool({ type: 'pan', cursor: 'grab' })
  }
  const toggleConnect = () => {
    const next = !connectionMode.isActive
    setConnectionMode({ isActive: next, fromEntityId: undefined })
    setCurrentTool({ type: 'select', cursor: next ? 'crosshair' : 'default' })
  }

  const types = [STICKY, ...typesForLayer(currentLayer)]
  const create = (t: EntityTypeDef) => { setTypesOpen(false); onCreateEntity(t.type) }

  const selectActive = currentTool.type === 'select' && !connectionMode.isActive
  // Add creates on the current layer, so it wears that layer's colour
  const tone = TONE[layerDef(currentLayer).tone]

  return (
    <div className="absolute left-1/2 -translate-x-1/2 bottom-3 lg:bottom-4 z-20 w-max safe-bottom pointer-events-none">
      <div ref={stripRef} className={`relative pointer-events-auto flex items-center gap-1 p-1 ${floatingPanel}`}>
        <button onClick={selectTool} className={btn(selectActive)} title="Select (V)" aria-label="Select tool" aria-pressed={selectActive}>
          <MousePointer2 className="h-5 w-5" />
          <Kbd k="V" />
        </button>
        <button onClick={panTool} className={btn(currentTool.type === 'pan')} title="Pan (H)" aria-label="Pan tool" aria-pressed={currentTool.type === 'pan'}>
          <Hand className="h-5 w-5" />
          <Kbd k="H" />
        </button>
        <button onClick={toggleConnect} className={btn(connectionMode.isActive)} title="Connect: tap a card, then another (C)" aria-label="Connect tool" aria-pressed={connectionMode.isActive}>
          <Zap className="h-5 w-5" />
          <Kbd k="C" />
        </button>

        {divider}

        {/* Add: primary click creates a blank sticky; chevron picks a layer type */}
        <div className="flex items-center">
          <button
            onClick={() => create(STICKY)}
            className={`inline-flex items-center gap-1.5 h-11 lg:h-10 pl-2.5 pr-2 border-2 border-ink ${tone.bg} ${tone.fg} hover:bg-ink hover:text-paper transition-colors`}
            title="Add sticky (Ctrl+Shift+N)"
          >
            <Plus className="h-5 w-5" strokeWidth={2.5} />
            <span className="hidden sm:inline mono-label">Add</span>
          </button>
          <button
            onClick={() => setTypesOpen(o => !o)}
            className={`inline-flex items-center justify-center h-11 lg:h-10 w-8 border-2 border-l-0 border-ink ${tone.bg} ${tone.fg} hover:bg-ink hover:text-paper transition-colors`}
            title="Choose entity type"
            aria-label="Choose entity type"
            aria-expanded={typesOpen}
          >
            <ChevronUp className={`h-4 w-4 transition-transform ${typesOpen ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {divider}

        <button
          onClick={() => setGridSettings({ snapToGrid: !gridSettings.snapToGrid })}
          className={btn(gridSettings.snapToGrid)}
          title={gridSettings.snapToGrid ? 'Snap to grid: on' : 'Snap to grid: off'}
          aria-label="Toggle snap to grid"
          aria-pressed={gridSettings.snapToGrid}
        >
          <Grid3x3 className="h-5 w-5" />
        </button>
        <button onClick={() => viewActions.zoomToFit?.()} className={btn(false)} title="Zoom to fit (Ctrl+0)" aria-label="Zoom to fit">
          <Maximize2 className="h-5 w-5" />
        </button>

        {/* Connect mode / connection feedback, just above the strip */}
        {!typesOpen && <ConnectStatus />}

        {typesOpen && (
          <div className={`absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 max-w-[calc(100vw-1.5rem)] max-h-[60dvh] overflow-y-auto ${floatingPanel}`}>
            <div className="mono-label flex items-center gap-2 px-3 py-2 text-ink-soft border-b-2 border-ink">
              <span className={`inline-block h-3 w-3 border-2 border-ink ${tone.bg}`} aria-hidden />
              Add to layer {String(currentLayer).padStart(2, '0')}
            </div>
            {types.map(t => (
              <button
                key={t.type}
                onClick={() => create(t)}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm font-medium text-ink hover:bg-ink hover:text-paper text-left"
              >
                <t.icon className="h-4 w-4" />
                {t.name}
                {t === STICKY && <span className="ml-auto mono-label opacity-70">blank</span>}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
