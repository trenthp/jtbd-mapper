'use client'

import { UserMenu } from '@/components/Auth'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Project } from '@prisma/client'
import {
  ArrowLeft, Undo2, Redo2, MoreHorizontal, Pencil, Trash2, Maximize2, Download,
} from 'lucide-react'
import { useHistoryStore } from '@/stores/historyStore'
import { useCanvasStore } from '@/stores/canvasStore'
import { useEntityStore } from '@/stores/entityStore'
import { useUIStore } from '@/stores/uiStore'
import { api } from '@/lib/client/api'
import { FlagCount, floatingPanel, iconBtn } from './chrome'

interface ProjectHeaderProps {
  project: Project
  onProjectChange: (project: Project) => void
  onDeleteRequest: () => void
  onExport: () => void
}

export function ProjectHeader({ project, onProjectChange, onDeleteRequest, onExport }: ProjectHeaderProps) {
  const router = useRouter()
  const { past, future, busy, undo, redo } = useHistoryStore()
  const zoom = useCanvasStore(s => s.viewport.zoom)
  const viewActions = useCanvasStore(s => s.viewActions)
  const clearSelection = useCanvasStore(s => s.clearSelection)
  const flaggedCount = useEntityStore(s => s.reconciliationStates.size)
  const openInspector = useUIStore(s => s.openInspector)

  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!menuOpen) return
    const close = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [menuOpen])

  // ---- inline rename ----
  const [renaming, setRenaming] = useState(false)
  const [draftName, setDraftName] = useState(project.name)
  const nameInput = useRef<HTMLInputElement>(null)
  useEffect(() => { if (renaming) { nameInput.current?.focus(); nameInput.current?.select() } }, [renaming])

  const commitRename = async () => {
    const name = draftName.trim()
    setRenaming(false)
    if (!name || name === project.name) { setDraftName(project.name); return }
    try {
      const updated = await api.updateProject(project.id, { name })
      onProjectChange({ ...project, ...updated })
    } catch (error) {
      console.error('Failed to rename project:', error)
      setDraftName(project.name)
    }
  }

  const openReview = () => {
    clearSelection()
    openInspector({ pinned: true })
  }

  return (
    <header className="bg-paper border-b-2 border-ink flex items-center gap-2 px-1.5 lg:px-2 py-1 z-30">
      {/* Left cluster */}
      <div className="flex items-center gap-1 min-w-0 flex-1">
        <button onClick={() => router.push('/projects')} className={iconBtn()} title="Back to projects" aria-label="Back to projects">
          <ArrowLeft className="h-5 w-5" />
        </button>
        {renaming ? (
          <input
            ref={nameInput}
            value={draftName}
            onChange={e => setDraftName(e.target.value)}
            onBlur={commitRename}
            onKeyDown={e => {
              if (e.key === 'Enter') commitRename()
              if (e.key === 'Escape') { setDraftName(project.name); setRenaming(false) }
            }}
            className="field h-10 px-2 text-base font-bold min-w-0 w-48 lg:w-64"
          />
        ) : (
          <button
            onClick={() => setRenaming(true)}
            className="group h-10 px-2 text-base font-bold text-ink truncate min-w-0 max-w-[40vw] lg:max-w-xs text-left inline-flex items-center gap-2 hover:underline underline-offset-4 decoration-2"
            title="Rename project"
          >
            <span className="truncate">{project.name}</span>
            <Pencil className="h-3.5 w-3.5 text-ink-soft opacity-0 group-hover:opacity-100 shrink-0" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Right cluster */}
      <div className="flex items-center gap-1">
        <button onClick={() => undo()} disabled={busy || past.length === 0} className={iconBtn()}
          title={past.length ? `Undo ${past[past.length - 1].label.toLowerCase()} (Ctrl+Z)` : 'Nothing to undo'} aria-label="Undo">
          <Undo2 className="h-5 w-5" />
        </button>
        <button onClick={() => redo()} disabled={busy || future.length === 0} className={iconBtn()}
          title={future.length ? `Redo ${future[0].label.toLowerCase()} (Ctrl+Y)` : 'Nothing to redo'} aria-label="Redo">
          <Redo2 className="h-5 w-5" />
        </button>

        <button
          onClick={() => viewActions.zoomToFit?.()}
          className="hidden lg:inline-flex items-center gap-1.5 h-10 px-2 font-mono text-xs font-medium text-ink hover:bg-ink hover:text-paper tabular-nums"
          title="Zoom to fit (Ctrl+0)"
        >
          <Maximize2 className="h-4 w-4" />
          {Math.round(zoom * 100)}%
        </button>

        <button
          onClick={openReview}
          className={`inline-flex items-center gap-1.5 h-10 px-2 text-sm font-bold transition-colors ${
            flaggedCount > 0 ? 'bg-flag text-ink border-2 border-ink hover:bg-ink hover:text-paper' : 'text-ink hover:bg-ink hover:text-paper'
          }`}
          title="Review queue"
          aria-label={flaggedCount > 0 ? `Review queue, ${flaggedCount} flagged` : 'Review queue'}
        >
          <span className="inline-block h-3 w-3 border-2 border-current" aria-hidden="true" />
          <span className="hidden sm:inline">Review</span>
          {flaggedCount > 0 && <FlagCount count={flaggedCount} className="bg-white" />}
        </button>

        <div className="relative" ref={menuRef}>
          <button onClick={() => setMenuOpen(o => !o)} className={iconBtn(menuOpen)} title="More" aria-label="More actions" aria-expanded={menuOpen}>
            <MoreHorizontal className="h-5 w-5" />
          </button>
          {menuOpen && (
            <div className={`absolute right-0 mt-1 w-52 ${floatingPanel} z-50`}>
              <MenuItem icon={Pencil} label="Rename project" onClick={() => { setMenuOpen(false); setRenaming(true) }} />
              <MenuItem icon={Download} label="Export as JSON" onClick={() => { setMenuOpen(false); onExport() }} />
              <div className="border-t-2 border-ink" />
              <MenuItem icon={Trash2} label="Delete project" danger onClick={() => { setMenuOpen(false); onDeleteRequest() }} />
            </div>
          )}
        </div>

        <UserMenu className="ml-1" />
      </div>
    </header>
  )
}

function MenuItem({ icon: Icon, label, onClick, danger }: { icon: typeof Pencil; label: string; onClick: () => void; danger?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-2 px-3 h-11 lg:h-10 text-sm font-medium text-left ${
        danger ? 'text-danger hover:bg-danger hover:text-white' : 'text-ink hover:bg-ink hover:text-paper'
      }`}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
      {label}
    </button>
  )
}
