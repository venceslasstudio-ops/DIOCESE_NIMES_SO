import Link from 'next/link'

import { trackEvent } from '../../lib/analytics/plausible'

interface MissionItem {
  id: string
  titre: string
  paroisseNom: string
  slug: string
}

interface MissionsGridProps {
  missions: MissionItem[]
}

export function MissionsGrid({ missions }: MissionsGridProps) {
  if (missions.length === 0) {
    return (
      <p className="text-sm text-[var(--color-text-primary)]/60">
        Aucune campagne en cours. Découvrez les autres façons de soutenir.
      </p>
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {missions.map((mission) => (
        <article
          key={mission.id}
          className="flex flex-col rounded-xl border border-[var(--color-border)]/30 bg-[var(--color-background)] p-4 transition-transform hover:-translate-y-0.5 motion-safe:duration-200"
        >
          <h3 className="font-display text-base font-semibold text-[var(--color-text-primary)]">
            {mission.titre}
          </h3>
          <p className="text-sm text-[var(--color-text-primary)]/70">{mission.paroisseNom}</p>
          <div className="mt-3">
            <Link
              href={`/communaute/benevolat/${mission.slug}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-primary)]/10 px-3 py-1.5 text-sm font-medium text-[var(--color-primary)] transition-colors hover:bg-[var(--color-primary)]/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
              aria-label={`Soutenir la mission ${mission.titre} — nouvelle page`}
              onClick={() => {
                trackEvent('Dons Mission Clicked', { missionId: mission.id })
              }}
            >
              Soutenir cette mission
            </Link>
          </div>
        </article>
      ))}
    </div>
  )
}
