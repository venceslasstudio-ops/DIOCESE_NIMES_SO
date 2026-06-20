export default function Loading() {
  return (
    <div
      className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-6"
      aria-busy="true"
      aria-live="polite"
    >
      {/* Titre du hub */}
      <div className="h-7 w-48 rounded-md bg-[var(--c-neutral-200)] motion-safe:animate-pulse" />
      <div className="h-4 w-2/3 rounded bg-[var(--c-neutral-200)] motion-safe:animate-pulse" />
      {/* Grille de cartes (calendrier, groupes, bénévolat, annonces) */}
      <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="flex flex-col gap-3 rounded-xl bg-[var(--c-neutral-100)] p-4 motion-safe:animate-pulse"
          >
            <div className="h-10 w-10 rounded-lg bg-[var(--c-neutral-200)]" />
            <div className="h-4 w-1/2 rounded bg-[var(--c-neutral-200)]" />
            <div className="h-3 w-3/4 rounded bg-[var(--c-neutral-200)]" />
          </div>
        ))}
      </div>
      <span className="sr-only">Chargement de la communauté…</span>
    </div>
  )
}
