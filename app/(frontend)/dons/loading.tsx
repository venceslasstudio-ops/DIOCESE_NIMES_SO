export default function Loading() {
  return (
    <div
      className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6"
      aria-busy="true"
      aria-live="polite"
    >
      <div className="h-40 rounded-xl bg-[var(--color-surface)]/10 motion-safe:animate-pulse" />
      <div className="space-y-2">
        <div className="h-5 w-1/2 rounded-md bg-[var(--color-surface)]/10 motion-safe:animate-pulse" />
        <div className="h-3 w-3/4 rounded-md bg-[var(--color-surface)]/10 motion-safe:animate-pulse" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-32 rounded-lg bg-[var(--color-surface)]/5 motion-safe:animate-pulse"
          />
        ))}
      </div>
      <span className="sr-only">Chargement des campagnes…</span>
    </div>
  )
}
