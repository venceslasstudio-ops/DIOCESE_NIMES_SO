/**
 * Skeleton de chargement generique frontend (story 1.11).
 * Apparait dans les ~100ms et disparait au stream du contenu.
 *
 * Audit M8 (soft-404) : ce skeleton était `app/(frontend)/loading.tsx`. Une
 * Suspense boundary à la racine du groupe faisait flusher le shell en HTTP 200
 * AVANT que les pages détail ne puissent lancer `notFound()` → toutes les URLs
 * inexistantes répondaient 200 (soft-404). Il est désormais partagé par des
 * `loading.tsx` scopés dans des route groups `(liste)`/`(hub)`/`(accueil)` qui
 * ne recouvrent JAMAIS un segment dynamique `[slug]` : les pages détail et le
 * catch-all 404 rendent sans boundary au-dessus d'eux, donc avec un vrai
 * statut 404. Ne pas recréer de loading.tsx au-dessus d'un segment dynamique.
 *
 * NB: pas de `view-transition-name` ici — le `<main>` parent du layout porte
 * déjà `view-transition-name: page-content`, et ce skeleton est rendu
 * COMME enfant du main pendant Suspense. Mettre le même nom sur les deux
 * provoque "Unexpected duplicate view-transition-name: page-content" et
 * abort la transition.
 */
export function PageSkeleton() {
  return (
    <div
      className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-8"
      aria-busy="true"
      aria-live="polite"
    >
      <div className="h-4 w-1/4 rounded-md bg-[var(--c-neutral-100)] motion-safe:animate-pulse" />
      <div className="h-7 w-1/2 rounded-md bg-[var(--c-neutral-200)] motion-safe:animate-pulse" />
      <div className="mt-2 grid gap-3">
        <div className="h-44 rounded-[20px] bg-[var(--c-neutral-100)] motion-safe:animate-pulse" />
        <div className="h-28 rounded-[16px] bg-[var(--c-neutral-100)] motion-safe:animate-pulse" />
        <div className="h-28 rounded-[16px] bg-[var(--c-neutral-100)] motion-safe:animate-pulse" />
      </div>
      <span className="sr-only">Chargement…</span>
    </div>
  )
}
