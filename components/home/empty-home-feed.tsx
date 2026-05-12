import Link from 'next/link'

const PAROISSE_LABELS: Record<string, string> = {
  bethleem: 'Bethléem',
  'notre-dame-des-enfants': 'Notre-Dame des Enfants',
  caissargues: 'Caissargues',
  'saint-pierre': 'Saint-Pierre',
  'saint-cesaire': 'Saint-Césaire',
}

interface Props {
  paroisseSlug?: string
}

export function EmptyHomeFeed({ paroisseSlug }: Props) {
  const isParoisseFiltered = paroisseSlug && paroisseSlug !== 'toutes'
  const paroisseLabel = isParoisseFiltered ? (PAROISSE_LABELS[paroisseSlug] ?? paroisseSlug) : null

  return (
    <div className="flex flex-col items-center justify-center gap-4 py-16 text-center">
      <svg
        width="64"
        height="64"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        className="text-muted-foreground/40"
        aria-hidden="true"
      >
        <path d="M2 12c2-2 4-1 6 0 2-3 5-5 8-4 2-1 4 0 6 1-1 3-3 5-6 6-3 2-7 2-10 0-2-1-4-3-4-3z" />
        <path d="M14 5c1-1 2-1 3 0" />
      </svg>
      <p className="text-muted-foreground max-w-sm text-base">
        {paroisseLabel
          ? `Pas encore d'actualités cette semaine pour ${paroisseLabel}. Reviens dans quelques jours, ou explore `
          : "Pas encore d'actualités cette semaine. Reviens dans quelques jours, ou explore "}
        <Link
          href="/?paroisse=toutes"
          className="text-primary hover:text-primary/80 underline underline-offset-2"
        >
          toutes les paroisses
        </Link>
        .
      </p>
    </div>
  )
}
