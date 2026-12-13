/** Shared frame for the plain-language legal pages. */
export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <article className="mx-auto max-w-2xl px-4 py-14 sm:px-6 sm:py-20">
      <div role="note" className="mb-10 border-2 border-ink bg-flag px-4 py-3 text-sm leading-relaxed text-ink">
        <strong className="font-bold">Draft, not yet reviewed.</strong> This page is a plain-language placeholder
        and will be reviewed before Throughline launches publicly. It isn’t legal advice and may change.
      </div>
      <h1 className="font-display text-5xl leading-[0.98] font-black tracking-[-0.03em] sm:text-6xl">{title}</h1>
      <p className="mono-label mt-4 text-ink-faint">Draft · last updated {updated}</p>
      <div className="mt-10 space-y-8 border-t-[3px] border-ink pt-8 leading-relaxed text-ink-soft [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-black [&_h2]:tracking-[-0.02em] [&_h2]:text-ink [&_li]:mt-1.5 [&_p]:mt-3 [&_strong]:text-ink [&_ul]:mt-3 [&_ul]:list-[square] [&_ul]:pl-5">
        {children}
      </div>
    </article>
  )
}
