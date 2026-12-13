'use client'

import { useEffect } from 'react'
import { useUIStore } from '@/stores/uiStore'
import { useIsMobile } from '@/hooks/useMediaQuery'
import { OutlinePanel } from './OutlinePanel'
import { InspectorPanel } from './InspectorPanel'

interface WorkspaceLayoutProps {
  header: React.ReactNode
  canvas: React.ReactNode
  /** Optional docked panel (the first-run guide). It positions itself: over
   *  the canvas's top-right corner on desktop (absolute within <main>), a
   *  band above the canvas on mobile (in flow, `order-first`). */
  coach?: React.ReactNode
  onNavigateToEntity: (entityId: string) => void
}

/**
 * Header on top; outline | canvas | inspector below. On desktop the panels
 * are columns; on mobile the outline is a drawer and the inspector a bottom
 * sheet. Same panel components either way.
 */
export function WorkspaceLayout({ header, canvas, coach, onNavigateToEntity }: WorkspaceLayoutProps) {
  const isMobile = useIsMobile()
  const outlineOpen = useUIStore(s => s.outlineOpen)
  const setOutlineOpen = useUIStore(s => s.setOutlineOpen)
  const inspectorOpen = useUIStore(s => s.inspectorOpen)
  const openInspector = useUIStore(s => s.openInspector)
  const closeInspector = useUIStore(s => s.closeInspector)

  // Start with the outline closed on small screens
  useEffect(() => { if (isMobile) setOutlineOpen(false) }, [isMobile, setOutlineOpen])

  // The inspector opens only on request (details button, Review badge,
  // outline); selecting on the canvas doesn't open it. While open it shows
  // whatever is selected. Closing it keeps the selection.
  const showInspector = inspectorOpen
  const handleCloseInspector = closeInspector

  // Outline and inspector links: jump to the entity and show its details
  const navigate = (id: string) => {
    onNavigateToEntity(id)
    if (isMobile) setOutlineOpen(false)
    openInspector()
  }

  return (
    <div className="h-dvh flex flex-col bg-gray-50">
      {header}

      <div className="flex-1 flex min-h-0 relative">
        {/* Outline: column on desktop, drawer on mobile */}
        {outlineOpen && !isMobile && (
          <aside className="w-72 shrink-0 bg-white border-r border-gray-200 flex flex-col">
            <OutlinePanel onNavigateToEntity={navigate} />
          </aside>
        )}
        {outlineOpen && isMobile && (
          <div className="fixed inset-0 z-40 flex">
            <div className="absolute inset-0 bg-black/30" onClick={() => setOutlineOpen(false)} />
            <aside className="relative w-[85vw] max-w-sm bg-white shadow-xl flex flex-col">
              <OutlinePanel onNavigateToEntity={navigate} onClose={() => setOutlineOpen(false)} />
            </aside>
          </div>
        )}

        {/* Canvas */}
        <main className="flex-1 relative min-w-0 flex flex-col">
          <div className="flex-1 relative min-h-0">{canvas}</div>
          {coach}
        </main>

        {/* Inspector: column on desktop, bottom sheet on mobile */}
        {showInspector && !isMobile && (
          <aside className="w-80 shrink-0 bg-white border-l border-gray-200 flex flex-col">
            <InspectorPanel onNavigateToEntity={navigate} onClose={handleCloseInspector} />
          </aside>
        )}
        {showInspector && isMobile && (
          <div className="fixed inset-0 z-40 flex flex-col justify-end">
            <div className="absolute inset-0 bg-black/30" onClick={handleCloseInspector} />
            <div className="relative bg-white rounded-t-2xl shadow-2xl h-[60dvh] flex flex-col safe-bottom">
              <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-gray-300" />
              <InspectorPanel onNavigateToEntity={navigate} onClose={handleCloseInspector} />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
