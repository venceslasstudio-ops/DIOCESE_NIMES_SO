export default function Loading() {
  return (
    <div
      className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-6"
      aria-busy="true"
      aria-live="polite"
    >
      <div className="h-7 w-40 rounded-md bg-[var(--color-surface)]/10 motion-safe:animate-pulse" />
      <div className="mt-2 space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="space-y-2 rounded-lg bg-[var(--color-surface)]/5 p-4 motion-safe:animate-pulse"
          >
            <div className="h-4 w-3/4 rounded bg-[var(--color-surface)]/10" />
            <div className="h-3 w-full rounded bg-[var(--color-surface)]/10" />
            <div className="h-3 w-2/3 rounded bg-[var(--color-surface)]/10" />
          </div>
        ))}
      </div>
      <span className="sr-only">Chargement des homélies…</span>
    </div>
  )
}
