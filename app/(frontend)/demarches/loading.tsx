export default function Loading() {
  return (
    <div
      className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-6"
      aria-busy="true"
      aria-live="polite"
    >
      {/* Titre */}
      <div className="h-7 w-56 rounded-md bg-[var(--c-neutral-200)] motion-safe:animate-pulse" />
      <div className="h-4 w-2/3 rounded bg-[var(--c-neutral-200)] motion-safe:animate-pulse" />
      {/* Liste des démarches (baptême, mariage, obsèques…) */}
      <div className="mt-2 flex flex-col gap-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-4 rounded-xl bg-[var(--c-neutral-100)] p-4 motion-safe:animate-pulse"
          >
            <div className="h-11 w-11 rounded-lg bg-[var(--c-neutral-200)]" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-2/5 rounded bg-[var(--c-neutral-200)]" />
              <div className="h-3 w-3/4 rounded bg-[var(--c-neutral-200)]" />
            </div>
          </div>
        ))}
      </div>
      <span className="sr-only">Chargement des démarches…</span>
    </div>
  )
}
