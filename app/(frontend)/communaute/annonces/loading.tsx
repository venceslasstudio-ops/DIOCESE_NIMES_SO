export default function Loading() {
  return (
    <div
      className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-6"
      aria-busy="true"
      aria-live="polite"
    >
      <div className="h-7 w-40 rounded-md bg-[var(--color-surface)]/10 motion-safe:animate-pulse" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="flex flex-col gap-2 rounded-xl bg-[var(--color-surface)]/5 p-3 motion-safe:animate-pulse"
          >
            <div className="aspect-video w-full rounded-md bg-[var(--color-surface)]/10" />
            <div className="h-4 w-2/3 rounded bg-[var(--color-surface)]/10" />
            <div className="h-3 w-full rounded bg-[var(--color-surface)]/10" />
            <div className="h-3 w-3/4 rounded bg-[var(--color-surface)]/10" />
          </div>
        ))}
      </div>
      <span className="sr-only">Chargement des annonces…</span>
    </div>
  )
}
