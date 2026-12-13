'use client'

import { useEffect, useState } from 'react'
import { Check, ChevronDown, ChevronUp } from 'lucide-react'
import { useEntityStore } from '@/stores/entityStore'
import { useCanvasStore } from '@/stores/canvasStore'
import { useIsMobile } from '@/hooks/useMediaQuery'
import { createEntity } from '@/lib/commands'
import { layerDef, typeDef } from '@/lib/entityTypes'
import {
  guideProgress, guideCardPosition, StepId, STEP_IDS,
  FOUNDATION_LAYER, NEXT_LAYER, USER_NEED_TYPE, OBJECTIVE_TYPE, SPEC_TYPE,
} from '@/lib/onboarding'

interface StepCopy {
  label: string
  title: string
  body: string
}

function stepCopy(id: StepId): StepCopy {
  const foundation = layerDef(FOUNDATION_LAYER).name
  const next = layerDef(NEXT_LAYER).name
  switch (id) {
    case 'foundation': return {
      label: 'Foundation',
      title: 'Start with the foundation',
      body: `${foundation} holds what must stay true: what people need to get done, and what the business needs. No solutions here. Add a card with Add in the toolbar.`,
    }
    case 'userNeed': return {
      label: 'User need',
      title: 'Add a user need',
      body: 'A job someone is trying to get done, in their words. Add one here, or change a sticky’s type in its details (the ⋯ button).',
    }
    case 'objective': return {
      label: 'Objective',
      title: 'Add a business objective',
      body: 'What the business needs from this work. Something you could measure is best.',
    }
    case 'goUp': return {
      label: 'Up a layer',
      title: 'Go up a layer',
      body: `Everything above the foundation is a decision made to serve it. Switch to ${next}.`,
    }
    case 'connect': return {
      label: 'Connect',
      title: 'Connect a specification to the need',
      body: 'Add a specification, then connect it down to your user need: drag from the card’s edge handle, or choose Connect (C), tap the specification, then tap the need.',
    }
    case 'finish': return {
      label: 'Finish',
      title: 'That is the thread',
      body: 'Edit a foundation card and everything built on it is flagged for review. Cards above the foundation with no path down to it are marked untraced.',
    }
  }
}

/** Add a card of `type` on its own layer, next to its neighbours, and start editing its title. */
async function addGuidedCard(projectId: string, type: string) {
  const def = typeDef(type)
  const canvas = useCanvasStore.getState()
  if (canvas.currentLayer !== def.layer) canvas.setCurrentLayer(def.layer)
  const pos = guideCardPosition(useEntityStore.getState().entities.values(), def.layer)
  const created = await createEntity({
    projectId,
    type,
    layer: def.layer,
    title: `New ${def.name.toLowerCase()}`,
    data: {},
    positionX: pos.x,
    positionY: pos.y,
  })
  const after = useCanvasStore.getState()
  after.viewActions.panTo?.(pos.x, pos.y)
  after.setSelectionState({ selectedEntities: new Set([created.id]), selectedConnections: new Set() })
  after.requestTitleEdit(created.id)
}

async function markOnboarded() {
  const res = await fetch('/api/onboarding', { method: 'POST' })
  if (!res.ok) throw new Error(`Failed to complete onboarding (${res.status})`)
}

const primaryBtn = 'inline-flex items-center h-9 px-3 bg-ink text-paper text-sm font-medium hover:bg-ink/85 disabled:opacity-50'
const monoLabel = 'font-mono text-[11px] uppercase tracking-wider text-ink-faint'

/**
 * First-run guide, docked in the workspace and never modal. Shown while the
 * signed-in user hasn't finished or skipped it. Each step completes on its
 * own by watching the entity and canvas stores (see lib/onboarding.ts).
 * Desktop: floats top-right of the canvas. Mobile: a band above the canvas,
 * so the canvas underneath stays fully usable.
 */
export function OnboardingCoach({ projectId }: { projectId: string }) {
  const [visible, setVisible] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [busy, setBusy] = useState(false)
  const isMobile = useIsMobile()

  const entities = useEntityStore(s => s.entities)
  const connections = useEntityStore(s => s.connections)
  const currentLayer = useCanvasStore(s => s.currentLayer)

  useEffect(() => {
    let cancelled = false
    fetch('/api/onboarding')
      .then(res => (res.ok ? res.json() : null))
      .then(body => { if (!cancelled && body?.onboarding && !body.onboarding.onboardedAt) setVisible(true) })
      .catch(error => console.error('Error fetching onboarding state:', error))
    return () => { cancelled = true }
  }, [])

  if (!visible) return null

  const progress = guideProgress({ entities: entities.values(), connections: connections.values(), currentLayer })
  const step = progress.current
  const copy = stepCopy(step)
  const stepNumber = STEP_IDS.indexOf(step) + 1

  const close = () => {
    setVisible(false)
    markOnboarded().catch(error => console.error('Error completing onboarding:', error))
  }

  const run = (fn: () => Promise<void>) => async () => {
    setBusy(true)
    try { await fn() } catch (error) { console.error('Guide action failed:', error) } finally { setBusy(false) }
  }

  const hasNextLayerCard = Array.from(entities.values()).some(e => e.layer === NEXT_LAYER)
  let action: { label: string; onClick: () => void } | null = null
  if (step === 'userNeed') action = { label: 'Add a user need', onClick: run(() => addGuidedCard(projectId, USER_NEED_TYPE)) }
  else if (step === 'objective') action = { label: 'Add an objective', onClick: run(() => addGuidedCard(projectId, OBJECTIVE_TYPE)) }
  else if (step === 'goUp') action = { label: `Go to ${layerDef(NEXT_LAYER).name}`, onClick: () => useCanvasStore.getState().setCurrentLayer(NEXT_LAYER) }
  else if (step === 'connect' && !hasNextLayerCard) action = { label: 'Add a specification', onClick: run(() => addGuidedCard(projectId, SPEC_TYPE)) }
  else if (step === 'finish') action = { label: 'Finish', onClick: close }

  const placement = isMobile
    ? 'relative order-first shrink-0 border-b border-ink/80'
    : 'absolute right-3 top-3 z-20 w-80 max-w-[calc(100%-1.5rem)] border border-ink/80'

  return (
    <aside className={`${placement} bg-white text-ink`} aria-label="Getting started guide">
      <div className="flex items-center gap-2 px-3 h-10 border-b border-rule">
        <span className={monoLabel}>Guide {stepNumber}/{STEP_IDS.length}</span>
        {collapsed && <span className="flex-1 min-w-0 truncate text-sm font-medium">{copy.title}</span>}
        {!collapsed && <span className="flex-1" />}
        <button onClick={close} className="h-8 px-1 text-xs text-ink-soft underline underline-offset-2 hover:text-ink shrink-0">
          Skip guide
        </button>
        <button
          onClick={() => setCollapsed(c => !c)}
          className="inline-flex items-center justify-center h-8 w-8 -mr-1 text-ink-soft hover:text-ink"
          aria-label={collapsed ? 'Expand guide' : 'Collapse guide'}
          aria-expanded={!collapsed}
        >
          {collapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
        </button>
      </div>

      {!collapsed && (
        <div className="px-3 py-3" aria-live="polite">
          <h2 className="text-base font-semibold leading-snug">{copy.title}</h2>
          <p className="mt-1 text-sm text-ink-soft">{copy.body}</p>
          {action && (
            <div className="mt-3 flex items-center gap-2">
              <button onClick={action.onClick} disabled={busy} className={primaryBtn}>{action.label}</button>
              {step === 'finish' && <span className="text-xs text-ink-faint">The guide won’t show again.</span>}
            </div>
          )}

          {!isMobile && (
            <ol className="mt-3 pt-3 border-t border-rule space-y-1">
              {STEP_IDS.map((id, i) => {
                const done = progress.done[id]
                const isCurrent = id === step
                return (
                  <li key={id} className={`flex items-center gap-2 text-sm ${isCurrent ? 'text-ink font-medium' : done ? 'text-ink-soft' : 'text-ink-faint'}`}>
                    <span className="font-mono text-[11px] w-5 tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                    <span className="flex-1">{stepCopy(id).label}</span>
                    {done && <Check className="h-3.5 w-3.5" aria-label="done" />}
                  </li>
                )
              })}
            </ol>
          )}
        </div>
      )}
    </aside>
  )
}
