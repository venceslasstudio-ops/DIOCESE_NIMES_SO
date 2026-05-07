import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Hors ligne',
  description: 'Vous êtes hors ligne. Certains contenus restent accessibles.',
}

export default function OfflinePage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-8 px-6 py-12 text-center">
      <div className="flex flex-col items-center gap-4">
        <div
          className="flex h-20 w-20 items-center justify-center rounded-full"
          style={{ background: 'var(--color-surface-raised, #2A2F2B)' }}
          aria-hidden="true"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="40"
            height="40"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="opacity-60"
          >
            <line x1="2" y1="2" x2="22" y2="22" />
            <path d="M8.5 16.5a5 5 0 0 1 7 0" />
            <path d="M2 8.82a15 15 0 0 1 4.17-2.65" />
            <path d="M10.66 5c4.01-.36 8.14.9 11.34 3.76" />
            <path d="M16.85 11.25a10 10 0 0 1 2.22 1.68" />
            <path d="M5 13a10 10 0 0 1 5.24-2.76" />
            <circle cx="12" cy="20" r="1" />
          </svg>
        </div>

        <div>
          <h1 className="font-display text-2xl font-semibold">Vous êtes hors ligne</h1>
          <p className="mt-2 text-sm opacity-60">
            Certains contenus mis en cache restent accessibles.
          </p>
        </div>
      </div>

      <div className="flex w-full max-w-xs flex-col gap-3">
        <p className="text-xs font-medium tracking-wide uppercase opacity-40">
          Pages disponibles hors ligne
        </p>
        <nav className="flex flex-col gap-2" aria-label="Contenus hors ligne">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-xl px-4 py-3 transition-colors"
            style={{ background: 'var(--color-surface-raised, #2A2F2B)' }}
          >
            <span aria-hidden="true">🏠</span>
            <span className="text-sm">Accueil</span>
          </Link>
          <Link
            href="/prier"
            className="flex items-center gap-3 rounded-xl px-4 py-3 transition-colors"
            style={{ background: 'var(--color-surface-raised, #2A2F2B)' }}
          >
            <span aria-hidden="true">🙏</span>
            <span className="text-sm">Prier — lectures du jour</span>
          </Link>
        </nav>
      </div>

      <div className="flex w-full max-w-xs flex-col gap-2">
        <p className="text-xs font-medium tracking-wide uppercase opacity-40">Nos paroisses</p>
        <nav className="flex flex-wrap justify-center gap-2" aria-label="Paroisses">
          {[
            { slug: 'bethleem', label: 'Bethléem' },
            { slug: 'notre-dame-des-enfants', label: 'Notre-Dame des Enfants' },
            { slug: 'caissargues', label: 'Caissargues' },
            { slug: 'saint-pierre', label: 'Saint-Pierre' },
            { slug: 'saint-cesaire', label: 'Saint-Césaire' },
          ].map(({ slug, label }) => (
            <Link
              key={slug}
              href={`/paroisses/${slug}`}
              className="rounded-full px-3 py-1 text-xs transition-opacity hover:opacity-80"
              style={{ background: 'var(--color-surface-raised, #2A2F2B)' }}
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>

      <p className="max-w-xs text-xs opacity-40">
        Reconnectez-vous à internet pour accéder à tous les contenus.
      </p>
    </div>
  )
}
