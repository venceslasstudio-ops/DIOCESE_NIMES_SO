export default function Loading() {
  return (
    <div
      className="mx-auto flex max-w-2xl flex-col gap-3 px-4 py-6"
      aria-busy="true"
      aria-live="polite"
    >
      <div className="h-6 w-40 rounded-md bg-[var(--color-surface)]/10 motion-safe:animate-pulse" />
      <div className="mt-3 flex flex-col gap-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="flex items-start gap-3 rounded-lg bg-[var(--color-surface)]/5 p-3 motion-safe:animate-pulse"
          >
            <div className="h-8 w-8 rounded-full bg-[var(--color-surface)]/10" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-3/4 rounded bg-[var(--color-surface)]/10" />
              <div className="h-3 w-1/2 rounded bg-[var(--color-surface)]/10" />
            </div>
            <div className="h-3 w-14 rounded bg-[var(--color-surface)]/10" />
          </div>
        ))}
      </div>
      <span className="sr-only">Chargement des notifications…</span>
    </div>
  )
}
