import Link from 'next/link'

interface DemarchesCtaProps {
  paroisseSlug: string
}

export function DemarchesCta({ paroisseSlug }: DemarchesCtaProps) {
  return (
    <section
      aria-labelledby="demarches-heading"
      className="bg-card border-border rounded-xl border p-6 md:p-8"
    >
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-primary mt-1 shrink-0"
            aria-hidden="true"
          >
            <path d="M12 3v18" />
            <path d="M3 12h18" />
          </svg>
          <div>
            <h2 id="demarches-heading" className="font-display text-xl font-semibold">
              Faire une démarche dans cette paroisse
            </h2>
            <p className="text-muted-foreground mt-1 max-w-md text-sm">
              Baptême, mariage, confession, obsèques… toutes les démarches peuvent commencer ici.
            </p>
          </div>
        </div>
        <Link
          href={`/demarches?paroisse=${paroisseSlug}`}
          className="bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:ring-ring inline-flex items-center rounded-lg px-5 py-2.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2"
        >
          Voir les démarches
        </Link>
      </div>
    </section>
  )
}
