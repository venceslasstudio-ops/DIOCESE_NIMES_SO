export default function Loading() {
  return (
    <div
      className="mx-auto flex max-w-4xl flex-col gap-4 px-4 py-6"
      aria-busy="true"
      aria-live="polite"
    >
      {/* Titre */}
      <div className="h-7 w-44 rounded-md bg-[var(--c-neutral-200)] motion-safe:animate-pulse" />
      {/* Trombinoscope */}
      <div className="mt-2 grid grid-cols-2 gap-4 sm:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="flex flex-col items-center gap-3 rounded-xl bg-[var(--c-neutral-100)] p-4 motion-safe:animate-pulse"
          >
            <div className="h-20 w-20 rounded-full bg-[var(--c-neutral-200)]" />
            <div className="h-4 w-3/4 rounded bg-[var(--c-neutral-200)]" />
            <div className="h-3 w-1/2 rounded bg-[var(--c-neutral-200)]" />
          </div>
        ))}
      </div>
      <span className="sr-only">Chargement de l’équipe…</span>
    </div>
  )
}
