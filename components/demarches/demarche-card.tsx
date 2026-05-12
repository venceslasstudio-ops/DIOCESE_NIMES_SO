import Link from 'next/link'

import type { Demarche, DemarcheAudience } from '../../lib/demarches/schema'

import { DemarcheIcon } from './demarche-icon'

export interface DemarcheCardProps {
  demarche: Pick<
    Demarche,
    'slug' | 'titre' | 'sousTitre' | 'icone' | 'audience' | 'urgence' | 'delaiTypique'
  >
  paroisseSlug?: string | null
  /** Tel d'urgence à afficher en badge pour les démarches `urgent`. */
  urgencyPhone?: string | null
}

const AUDIENCE_LABEL: Record<DemarcheAudience, string> = {
  enfant: 'Enfant',
  adolescent: 'Ado',
  adulte: 'Adulte',
  famille: 'Famille',
  endeuilles: 'Familles en deuil',
  curieux: 'Curieux',
  tous: 'Tous',
}

export function DemarcheCard({ demarche, paroisseSlug, urgencyPhone }: DemarcheCardProps) {
  const href = paroisseSlug
    ? `/demarches/${demarche.slug}?paroisse=${encodeURIComponent(paroisseSlug)}`
    : `/demarches/${demarche.slug}`

  const isUrgent = demarche.urgence === 'urgent'

  const ariaLabel = `Démarche : ${demarche.titre}. ${demarche.sousTitre}. Délai typique ${demarche.delaiTypique}.`

  return (
    <article
      className={[
        'group relative flex h-full flex-col rounded-xl border bg-[var(--color-background)] p-5 transition-shadow',
        'border-[var(--color-border)]/30',
        'hover:shadow-lg',
        'motion-safe:transition-transform motion-safe:hover:-translate-y-0.5',
        'focus-within:ring-2 focus-within:ring-[var(--color-primary)] focus-within:ring-offset-2',
        isUrgent ? 'border-red-500/60 bg-red-50/40 dark:bg-red-950/20' : '',
      ].join(' ')}
      data-urgent={isUrgent || undefined}
      data-slug={demarche.slug}
    >
      {isUrgent && urgencyPhone ? (
        <div
          className="mb-3 inline-flex items-center gap-2 self-start rounded-md bg-red-600 px-3 py-1.5 text-xs font-semibold text-white"
          role="status"
        >
          <span aria-hidden="true">⚠</span>
          <span>Urgence — {urgencyPhone}</span>
        </div>
      ) : null}

      <div className="flex items-start gap-3">
        <div
          className={[
            'flex h-12 w-12 shrink-0 items-center justify-center rounded-lg',
            isUrgent
              ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-200'
              : 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]',
          ].join(' ')}
        >
          <DemarcheIcon name={demarche.icone} />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-lg leading-tight font-semibold text-[var(--color-text-primary)]">
            {demarche.titre}
          </h3>
          <p className="mt-1 text-sm text-[var(--color-text-primary)]/75">{demarche.sousTitre}</p>
        </div>
      </div>

      <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Audience">
        {demarche.audience.map((a) => (
          <li
            key={a}
            className="rounded-full bg-[var(--color-primary)]/10 px-2 py-0.5 text-xs font-medium text-[var(--color-text-primary)]/80"
          >
            {AUDIENCE_LABEL[a]}
          </li>
        ))}
      </ul>

      <div className="mt-auto flex items-end justify-between gap-3 pt-4">
        <p className="text-xs text-[var(--color-text-primary)]/60">{demarche.delaiTypique}</p>
        <Link
          href={href}
          className="inline-flex items-center gap-1 rounded-md text-sm font-medium text-[var(--color-primary)] underline-offset-4 hover:underline focus:outline-none focus-visible:underline"
          aria-label={ariaLabel}
        >
          <span aria-hidden="true" className="absolute inset-0" />
          <span className="relative">En savoir plus</span>
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  )
}
