// Shared class names and small pieces for the workspace chrome, so the
// header, layer nav, outline, inspector and review queue stay consistent.

/** Square icon button: inverts on hover. Pass `true` for the pressed state. */
export const iconBtn = (active = false) =>
  `inline-flex items-center justify-center h-11 w-11 lg:h-10 lg:w-10 shrink-0 transition-colors disabled:opacity-40 disabled:pointer-events-none ${
    active ? 'bg-ink text-paper' : 'text-ink hover:bg-ink hover:text-paper'
  }`

/** Inspector inputs, selects and textareas. */
export const fieldClass = 'field px-2.5 py-2 lg:py-1.5 text-sm'

/** Field label above an input. */
export const fieldLabel = 'mono-label block text-ink-soft mb-1'

/** Section heading inside a panel. */
export const sectionHeading = 'mono-label text-ink-soft flex items-center gap-1.5'

/** Floating panel over the canvas or a dropdown menu. */
export const floatingPanel = 'bg-white border-2 border-ink'

/** Small yellow square marking something flagged for review. */
export function FlagMark({ className = '' }: { className?: string }) {
  return (
    <span
      role="img"
      aria-label="Needs review"
      title="Needs review"
      className={`inline-block h-3 w-3 shrink-0 border-2 border-ink bg-flag ${className}`}
    />
  )
}

/** Yellow count badge for flagged items. */
export function FlagCount({ count, className = '' }: { count: number; className?: string }) {
  return (
    <span
      className={`inline-flex h-5 min-w-5 items-center justify-center border-2 border-ink bg-flag px-1 font-mono text-[11px] leading-none font-medium text-ink tabular-nums ${className}`}
      title={`${count} flagged for review`}
    >
      {count}
    </span>
  )
}
