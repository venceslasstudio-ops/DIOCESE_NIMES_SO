export default function Loading() {
  return (
    <div
      className="mx-auto flex max-w-2xl flex-col gap-4 px-4 py-6"
      aria-busy="true"
      aria-live="polite"
    >
      <div className="h-7 w-40 rounded-md bg-[var(--c-neutral-200)] motion-safe:animate-pulse" />
      <div className="mt-2 space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center justify-between rounded-lg bg-[var(--c-neutral-100)] px-4 py-3 motion-safe:animate-pulse"
          >
            <div className="space-y-2">
              <div className="h-4 w-40 rounded bg-[var(--c-neutral-200)]" />
              <div className="h-3 w-56 rounded bg-[var(--c-neutral-200)]" />
            </div>
            <div className="h-6 w-10 rounded-full bg-[var(--c-neutral-200)]" />
          </div>
        ))}
      </div>
      <span className="sr-only">Chargement des paramètres…</span>
    </div>
  )
}
