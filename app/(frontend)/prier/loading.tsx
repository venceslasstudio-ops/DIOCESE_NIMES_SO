export default function Loading() {
  return (
    <div
      className="mx-auto flex max-w-2xl flex-col gap-4 px-4 py-6"
      aria-busy="true"
      aria-live="polite"
    >
      {/* Bandeau date / navigation */}
      <div className="flex items-center justify-between">
        <div className="h-9 w-9 rounded-full bg-[var(--c-neutral-200)] motion-safe:animate-pulse" />
        <div className="h-5 w-44 rounded-md bg-[var(--c-neutral-200)] motion-safe:animate-pulse" />
        <div className="h-9 w-9 rounded-full bg-[var(--c-neutral-200)] motion-safe:animate-pulse" />
      </div>
      {/* Titre de l'office */}
      <div className="mt-2 h-7 w-2/3 rounded-md bg-[var(--c-neutral-200)] motion-safe:animate-pulse" />
      {/* Blocs de lecture */}
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="space-y-2 rounded-lg bg-[var(--c-neutral-100)] p-4 motion-safe:animate-pulse"
        >
          <div className="h-4 w-1/3 rounded bg-[var(--c-neutral-200)]" />
          <div className="h-3 w-full rounded bg-[var(--c-neutral-200)]" />
          <div className="h-3 w-11/12 rounded bg-[var(--c-neutral-200)]" />
          <div className="h-3 w-3/4 rounded bg-[var(--c-neutral-200)]" />
        </div>
      ))}
      <span className="sr-only">Chargement des lectures du jour…</span>
    </div>
  )
}
