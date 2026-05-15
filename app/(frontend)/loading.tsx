/**
 * Skeleton de chargement generique frontend (story 1.11).
 * Apparait dans les ~100ms et disparait au stream du contenu.
 *
 * NB: pas de `view-transition-name` ici — le `<main>` parent du layout porte
 * déjà `view-transition-name: page-content`, et ce skeleton est rendu
 * COMME enfant du main pendant Suspense. Mettre le même nom sur les deux
 * provoque "Unexpected duplicate view-transition-name: page-content" et
 * abort la transition.
 */
export default function Loading() {
  return (
    <div
      className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-8"
      aria-busy="true"
      aria-live="polite"
    >
      <div className="h-7 w-1/3 rounded-md bg-[var(--color-surface)]/10 motion-safe:animate-pulse" />
      <div className="h-4 w-2/3 rounded-md bg-[var(--color-surface)]/10 motion-safe:animate-pulse" />
      <div className="mt-4 grid gap-3">
        <div className="h-32 rounded-md bg-[var(--color-surface)]/5 motion-safe:animate-pulse" />
        <div className="h-32 rounded-md bg-[var(--color-surface)]/5 motion-safe:animate-pulse" />
        <div className="h-32 rounded-md bg-[var(--color-surface)]/5 motion-safe:animate-pulse" />
      </div>
      <span className="sr-only">Chargement…</span>
    </div>
  )
}
