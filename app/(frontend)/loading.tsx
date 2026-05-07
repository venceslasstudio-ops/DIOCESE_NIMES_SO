/**
 * Skeleton de chargement generique frontend (story 1.11).
 * Apparait dans les ~100ms et disparait au stream du contenu.
 * `view-transition-name: page-content` partagé avec le main du layout
 * pour eviter le flash entre skeleton et content sous Chromium.
 */
export default function Loading() {
  return (
    <div
      className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-8"
      style={{ viewTransitionName: 'page-content' }}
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
