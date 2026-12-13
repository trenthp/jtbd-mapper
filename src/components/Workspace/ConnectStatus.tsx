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
          className={`pointer-events-auto flex items-center gap-3 max-w-full rounded-lg px-3 py-2 text-sm shadow-lg text-white ${
            notice.kind === 'error' ? 'bg-red-600' : 'bg-gray-900'
          }`}
          role={notice.kind === 'error' ? 'alert' : 'status'}
        >
          {notice.kind === 'connected' ? (
            <span className="flex items-center gap-1 min-w-0">
              <span className="shrink-0">Connected</span>
              <span className="truncate max-w-[8rem] sm:max-w-[12rem] font-medium">{notice.from}</span>
              <span className="shrink-0" aria-label="to">→</span>
              <span className="truncate max-w-[8rem] sm:max-w-[12rem] font-medium">{notice.to}</span>
            </span>
          ) : (
            <span className="min-w-0">{notice.text}</span>
          )}
          {notice.kind === 'connected' && canUndo && (
            <button onClick={undo} className="shrink-0 font-semibold text-blue-300 hover:text-blue-200 px-1 -my-1 py-1">
              Undo
            </button>
          )}
          <button
            onClick={() => clearNotice(notice.id)}
            className="shrink-0 -mr-1 p-1 text-white/70 hover:text-white"
            aria-label="Dismiss"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {status && (
        <div className="pointer-events-auto flex items-center gap-2 max-w-full rounded-full bg-blue-600 text-white pl-3.5 pr-1.5 py-1.5 text-sm font-medium shadow-lg">
          <span className="truncate">{status}</span>
          {isConnectMode && (
            <button
              onClick={() => cancelConnecting()}
              className="shrink-0 inline-flex items-center justify-center h-7 w-7 rounded-full hover:bg-blue-500"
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
