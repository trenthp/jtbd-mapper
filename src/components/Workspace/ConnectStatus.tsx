'use client'

import { useEffect } from 'react'
import { X } from 'lucide-react'
import { useCanvasStore } from '@/stores/canvasStore'
import { useConnectStore, cancelConnecting } from '@/stores/connectStore'
import { useHistoryStore } from '@/stores/historyStore'
import { useIsTouch } from '@/hooks/useMediaQuery'

const NOTICE_MS = { connected: 6000, info: 3500, error: 5000 } as const

/**
 * What's happening while connecting, shown just above the tool strip:
 * - a status pill in Connect mode ("pick a source" → "pick a target") or
 *   while dragging from a handle;
 * - a brief notice afterwards: "Connected A → B" with Undo, or why a card
 *   couldn't be connected.
 */
export function ConnectStatus() {
  const isConnectMode = useCanvasStore(s => s.connectionMode.isActive)
  const sourceId = useConnectStore(s => s.sourceId)
  const via = useConnectStore(s => s.via)
  const notice = useConnectStore(s => s.notice)
  const clearNotice = useConnectStore(s => s.clearNotice)
  // Undo is offered only while the connection is still the latest change
  const canUndo = useHistoryStore(s => !!notice?.command && s.past[s.past.length - 1] === notice.command && !s.busy)
  const isTouch = useIsTouch()

  useEffect(() => {
    if (!notice) return
    const t = setTimeout(() => clearNotice(notice.id), NOTICE_MS[notice.kind])
    return () => clearTimeout(t)
  }, [notice, clearNotice])

  const undo = () => {
    if (!notice) return
    clearNotice(notice.id)
    if (canUndo) useHistoryStore.getState().undo()
  }

  let status: string | null = null
  if (via === 'handle') status = 'Release on a highlighted card to connect'
  else if (isConnectMode && !sourceId) status = 'Connect — pick a source card'
  else if (isConnectMode) status = isTouch ? 'Now pick a target' : 'Now pick a target · Esc to cancel'

  if (!status && !notice) return null

  return (
    <div
      className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-max max-w-[calc(100vw-1.5rem)] flex flex-col items-center gap-2 pointer-events-none"
      aria-live="polite"
    >
      {notice && (
        <div
          className={`pointer-events-auto flex items-center gap-3 max-w-full border-2 px-3 py-2 text-sm text-white ${
            notice.kind === 'error' ? 'bg-danger border-danger' : 'bg-ink border-ink'
          }`}
          role={notice.kind === 'error' ? 'alert' : 'status'}
        >
          {notice.kind === 'connected' ? (
            <span className="flex items-center gap-1 min-w-0">
              <span className="shrink-0 mono-label">Connected</span>
              <span className="truncate max-w-[8rem] sm:max-w-[12rem] font-bold">{notice.from}</span>
              <span className="shrink-0 font-mono" aria-label="to">→</span>
              <span className="truncate max-w-[8rem] sm:max-w-[12rem] font-bold">{notice.to}</span>
            </span>
          ) : (
            <span className="min-w-0">{notice.text}</span>
          )}
          {notice.kind === 'connected' && canUndo && (
            <button onClick={undo} className="shrink-0 mono-label border-2 border-white px-2 py-1 -my-1 hover:bg-white hover:text-ink">
              Undo
            </button>
          )}
          <button
            onClick={() => clearNotice(notice.id)}
            className="shrink-0 -mr-1 p-1 text-white hover:bg-white hover:text-ink"
            aria-label="Dismiss"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {status && (
        <div className="pointer-events-auto flex items-center gap-2 max-w-full border-2 border-ink bg-white text-ink pl-3 pr-1 py-1">
          <span aria-hidden className="h-2.5 w-2.5 shrink-0 bg-ink" />
          <span className="truncate mono-label">{status}</span>
          {isConnectMode && (
            <button
              onClick={() => cancelConnecting()}
              className="shrink-0 inline-flex items-center justify-center h-7 w-7 hover:bg-ink hover:text-paper"
              aria-label={sourceId ? 'Cancel this connection' : 'Leave Connect mode'}
              title={sourceId ? 'Cancel (Esc)' : 'Leave Connect mode (Esc)'}
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      )}
    </div>
  )
}
