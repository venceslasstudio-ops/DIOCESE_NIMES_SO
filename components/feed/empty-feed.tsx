import Link from 'next/link'
import type { ParoisseSlug } from '../../lib/feed/params'

const PAROISSE_LABELS: Record<string, string> = {
  bethleem: 'Bethléem',
  'notre-dame-des-enfants': 'Notre-Dame des Enfants',
  caissargues: 'Caissargues',
  'saint-pierre': 'Saint-Pierre',
  'saint-cesaire': 'Saint-Césaire',
}

interface Props {
  paroisse?: ParoisseSlug
}

export function EmptyFeed({ paroisse }: Props) {
  const isParoisseFiltered = paroisse && paroisse !== 'toutes'
  const paroisseLabel = isParoisseFiltered ? (PAROISSE_LABELS[paroisse] ?? paroisse) : null

  return (
    <div className="flex flex-col items-center justify-center gap-4 py-16 text-center">
      <div className="text-5xl" aria-hidden="true">
        📭
      </div>
      <p className="text-muted-foreground max-w-sm text-base">
        {paroisseLabel
          ? `Aucune annonce pour ${paroisseLabel} pour le moment.`
          : 'Aucune annonce publiée pour le moment.'}
      </p>
      {isParoisseFiltered ? (
        <Link
          href="/annonces"
          className="border-border bg-card text-card-foreground hover:bg-muted focus-visible:ring-ring rounded-lg border px-5 py-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
        >
          Voir toutes les paroisses
        </Link>
      ) : null}
    </div>
  )
}
