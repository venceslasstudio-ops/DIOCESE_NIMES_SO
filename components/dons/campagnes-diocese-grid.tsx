interface Campagne {
  id: string | number
  titre: string
  slug: string
  resume: string
  imageUrl?: string | null
  urlOfficielle: string
  montantCible?: number | null
  montantCollecte?: number | null
  dateDebut?: string | null
  dateFin?: string | null
  categorie: string
  priorite: number
}

interface CampagnesDioceseGridProps {
  campagnes: Campagne[]
  lastFetchedAt: Date | null
}

function formatAge(date: Date): string {
  const diffMs = Date.now() - date.getTime()
  const diffH = Math.floor(diffMs / (1000 * 60 * 60))
  if (diffH < 1) return "à l'instant"
  if (diffH < 24) return `il y a ${diffH} h`
  const diffD = Math.floor(diffH / 24)
  return `il y a ${diffD} j`
}

function isVeryStale(date: Date): boolean {
  const diffMs = Date.now() - date.getTime()
  return diffMs > 48 * 60 * 60 * 1000
}

function getCategorieLabel(cat: string): string {
  switch (cat) {
    case 'denier':
      return 'Denier'
    case 'urgence':
      return 'Urgence'
    case 'mission':
      return 'Mission'
    case 'projet':
      return 'Projet'
    default:
      return cat
  }
}

function getCategorieColor(cat: string): string {
  switch (cat) {
    case 'denier':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300'
    case 'urgence':
      return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
    case 'mission':
      return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
    case 'projet':
      return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300'
    default:
      return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
  }
}

export function CampagnesDioceseGrid({ campagnes, lastFetchedAt }: CampagnesDioceseGridProps) {
  if (campagnes.length === 0) return null

  const showVeryStale = lastFetchedAt && isVeryStale(lastFetchedAt)

  return (
    <section aria-labelledby="campagnes-diocese-heading" className="mt-12">
      <h2
        id="campagnes-diocese-heading"
        className="font-display text-2xl font-semibold text-[var(--color-text-primary)] md:text-3xl"
      >
        Campagnes diocésaines en cours
      </h2>
      <p className="mt-2 text-sm text-[var(--color-text-primary)]/70">
        Actions soutenues par le diocèse de Nîmes — vos dons sont sécurisés et déductibles.
      </p>

      <ul className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {campagnes.map((c) => (
          <li key={String(c.id)}>
            <article className="group relative flex flex-col rounded-xl border border-[var(--color-border)]/30 bg-[var(--color-background)] p-5 transition-transform focus-within:ring-2 focus-within:ring-[var(--color-primary)] focus-within:ring-offset-2 hover:-translate-y-0.5 motion-safe:duration-200">
              <a
                href={c.urlOfficielle || '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="absolute inset-0 z-10 rounded-xl"
                aria-hidden="true"
                tabIndex={-1}
              >
                <span className="sr-only">{c.titre}</span>
              </a>

              <div className="flex items-start gap-3">
                {c.imageUrl ? (
                  <img
                    src={c.imageUrl}
                    alt=""
                    className="h-10 w-10 shrink-0 rounded-lg object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                    <svg
                      className="h-5 w-5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"
                      />
                    </svg>
                  </div>
                )}
                <div className="min-w-0">
                  <h3 className="font-display text-lg font-semibold text-[var(--color-text-primary)]">
                    {c.titre}
                  </h3>
                </div>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-[var(--color-text-primary)]/85">
                {c.resume}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${getCategorieColor(c.categorie)}`}
                >
                  {getCategorieLabel(c.categorie)}
                </span>
                {c.montantCible ? (
                  <span className="inline-flex items-center rounded-full bg-[var(--color-primary)]/10 px-2.5 py-0.5 text-xs font-medium text-[var(--color-primary)]">
                    Objectif : {c.montantCible.toLocaleString('fr-FR')} €
                  </span>
                ) : null}
              </div>

              <div className="mt-4 flex items-center gap-3 border-t border-[var(--color-border)]/20 pt-3">
                <a
                  href={c.urlOfficielle || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="relative z-20 inline-flex items-center gap-2 rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--color-primary)]/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2"
                  aria-label={`Soutenir — ${c.titre} (nouvel onglet)`}
                >
                  Soutenir
                  <span aria-hidden="true" className="text-[10px]">
                    ↗
                  </span>
                </a>
              </div>
            </article>
          </li>
        ))}
      </ul>

      {lastFetchedAt ? (
        <p
          className={`mt-3 text-xs ${showVeryStale ? 'font-medium text-orange-600 dark:text-orange-400' : 'text-[var(--color-text-primary)]/50'}`}
        >
          {showVeryStale
            ? `⚠️ Dernière mise à jour ${formatAge(lastFetchedAt)} — la source semble inaccessible.`
            : `Mis à jour ${formatAge(lastFetchedAt)}`}
        </p>
      ) : null}
    </section>
  )
}
