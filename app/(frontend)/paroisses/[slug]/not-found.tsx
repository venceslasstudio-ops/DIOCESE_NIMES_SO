import Link from 'next/link'

const PAROISSES = [
  { slug: 'bethleem', label: 'Bethléem' },
  { slug: 'notre-dame-des-enfants', label: 'Notre-Dame des Enfants' },
  { slug: 'caissargues', label: 'Caissargues' },
  { slug: 'saint-pierre', label: 'Saint-Pierre' },
  { slug: 'saint-cesaire', label: 'Saint-Césaire' },
]

export default function ParoisseNotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-8 px-6 py-16 text-center">
      <div className="flex flex-col items-center gap-4">
        <div
          className="flex h-24 w-24 items-center justify-center rounded-full"
          style={{ background: 'var(--color-surface-raised, rgba(122,158,126,0.12))' }}
          aria-hidden="true"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="44"
            height="44"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="opacity-50"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
            <path d="M11 8v3" />
            <circle cx="11" cy="14" r="0.5" fill="currentColor" />
          </svg>
        </div>
        <div>
          <h1 className="font-display text-2xl font-semibold">Paroisse introuvable</h1>
          <p className="mt-2 max-w-xs text-sm opacity-60">
            Cette paroisse n&apos;existe pas — voici nos 5 paroisses.
          </p>
        </div>
      </div>

      <nav className="flex w-full max-w-xs flex-col gap-2" aria-label="Nos paroisses">
        {PAROISSES.map(({ slug, label }) => (
          <Link
            key={slug}
            href={`/paroisses/${slug}`}
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition-opacity hover:opacity-80"
            style={{ background: 'var(--color-surface-raised, rgba(122,158,126,0.08))' }}
          >
            {label}
          </Link>
        ))}
      </nav>

      <Link href="/" className="text-sm opacity-40 transition-opacity hover:opacity-70">
        ← Retour à l&apos;accueil
      </Link>
    </div>
  )
}
