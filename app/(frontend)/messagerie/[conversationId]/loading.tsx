export default function Loading() {
  return (
    <div className="flex h-full flex-col gap-2 px-4 py-4" aria-busy="true" aria-live="polite">
      <div className="h-10 w-full rounded-md bg-[var(--color-surface)]/10 motion-safe:animate-pulse" />
      <div className="mt-3 flex flex-col gap-2">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className={`h-12 rounded-2xl bg-[var(--color-surface)]/10 motion-safe:animate-pulse ${
              i % 2 === 0 ? 'mr-auto w-2/3' : 'ml-auto w-3/5'
            }`}
          />
        ))}
      </div>
      <span className="sr-only">Chargement de la conversation…</span>
    </div>
  )
}
