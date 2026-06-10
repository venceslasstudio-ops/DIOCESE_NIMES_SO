import { ILLUSTRATIONS } from '@/lib/images/catalog'

/**
 * Crédits photographiques des illustrations libres de droits (lib/images/catalog.ts).
 * Rendu sous le contenu CMS de /mentions-legales — l'attribution est une
 * obligation des licences CC BY / CC BY-SA utilisées.
 */
export function PhotoCredits() {
  const entries = Object.values(ILLUSTRATIONS)
  return (
    <section aria-labelledby="credits-photos" className="mx-auto max-w-[68ch] px-4 pb-12">
      <h2 id="credits-photos" className="font-display text-[20px] font-medium text-[var(--c-text)]">
        Crédits photographiques
      </h2>
      <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--c-text-muted)]">
        Les illustrations de ce site proviennent de banques d&apos;images libres de droits.
      </p>
      <ul className="mt-3 space-y-1.5">
        {entries.map((img) => (
          <li key={img.src} className="text-[13px] leading-relaxed text-[var(--c-text-muted)]">
            {img.alt} —{' '}
            <a
              href={img.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--c-secondary)] underline underline-offset-2"
            >
              {img.credit}
            </a>{' '}
            ({img.license})
          </li>
        ))}
      </ul>
    </section>
  )
}
