'use client'

import { useEffect, useRef, useState } from 'react'
import { LogOut } from 'lucide-react'
import { signOutAction } from './actions'

export interface UserMenuUser {
  name?: string | null
  email?: string | null
  image?: string | null
}

/**
 * Avatar button with the signed-in user's name/email and a Sign out action.
 * Pass `user` when a server component already has the session; otherwise it
 * loads it from /api/auth/session on mount (so it can sit in client chrome).
 */
export function UserMenu({ user: userProp, className }: { user?: UserMenuUser | null; className?: string }) {
  const [fetched, setFetched] = useState<UserMenuUser | null>(null)
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const user = userProp ?? fetched

  useEffect(() => {
    if (userProp !== undefined) return
    let cancelled = false
    fetch('/api/auth/session')
      .then(res => (res.ok ? res.json() : null))
      .then(session => { if (!cancelled) setFetched(session?.user ?? null) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [userProp])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  if (!user) return null

  const label = user.name || user.email || 'Account'

  return (
    <div ref={rootRef} className={`relative ${className ?? ''}`}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account: ${label}`}
        className={`flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden border-2 border-ink font-mono text-xs font-medium transition-colors ${
          open ? 'bg-ink text-paper' : 'bg-white text-ink hover:bg-ink hover:text-paper'
        }`}
      >
        <Avatar user={user} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-1 w-64 max-w-[calc(100vw-1rem)] border-2 border-ink bg-white"
        >
          <div className="border-b-2 border-ink px-3 py-2.5">
            {user.name && <p className="truncate text-sm font-bold text-ink">{user.name}</p>}
            {user.email && <p className="truncate font-mono text-xs text-ink-soft">{user.email}</p>}
          </div>
          <form action={signOutAction}>
            <button
              type="submit"
              role="menuitem"
              className="flex h-11 w-full items-center gap-2 px-3 text-left text-sm font-medium text-ink hover:bg-ink hover:text-paper focus-visible:bg-ink focus-visible:text-paper focus-visible:outline-offset-[-4px] focus-visible:outline-paper"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  )
}

function Avatar({ user }: { user: UserMenuUser }) {
  const [broken, setBroken] = useState(false)
  if (user.image && !broken) {
    return (
      // Provider avatars (e.g. Google) are remote; next/image would need each host whitelisted.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={user.image}
        alt=""
        referrerPolicy="no-referrer"
        className="h-full w-full object-cover"
        onError={() => setBroken(true)}
      />
    )
  }
  const initial = (user.name || user.email || '?').trim().charAt(0).toUpperCase()
  return <span aria-hidden="true">{initial}</span>
}
