/** Shared frame for the plain-language legal pages. */
export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <article className="mx-auto max-w-2xl px-4 py-14 sm:px-6 sm:py-20">
      <div role="note" className="mb-10 rounded-xl border border-flag/40 bg-flag/10 px-4 py-3 text-sm leading-relaxed text-ink">
        <strong className="font-semibold">Draft — not yet reviewed.</strong> This page is a plain-language placeholder
        and will be reviewed before Throughline launches publicly. It isn’t legal advice and may change.
      </div>
      <h1 className="font-display text-4xl font-medium tracking-[-0.02em] sm:text-5xl">{title}</h1>
      <p className="mt-3 font-mono text-xs tracking-[0.08em] text-ink-faint uppercase">Draft · last updated {updated}</p>
      <div className="mt-10 space-y-8 leading-relaxed text-ink-soft [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-medium [&_h2]:text-ink [&_li]:mt-1.5 [&_p]:mt-3 [&_strong]:text-ink [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
        {children}
      </div>
    </article>
  )
}
