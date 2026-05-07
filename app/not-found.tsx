import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Page introuvable',
  robots: { index: false },
}

export default function NotFound() {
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
          <p className="font-mono text-sm font-medium tracking-widest opacity-40">404</p>
          <h1 className="font-display mt-1 text-2xl font-semibold">Page introuvable</h1>
          <p className="mt-2 max-w-xs text-sm opacity-60">
            Cette page n&apos;existe pas — peut-être qu&apos;elle a été déplacée.
          </p>
        </div>
      </div>

      <div className="flex w-full max-w-xs flex-col gap-3">
        <Link
          href="/"
          className="flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-medium transition-opacity hover:opacity-80 active:opacity-60"
          style={{
            background: 'var(--color-primary, #7A9E7E)',
            color: 'var(--color-on-primary, #fff)',
          }}
        >
          Retour à l&apos;accueil
        </Link>
        <Link
          href="/#paroisses"
          className="flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-medium transition-opacity hover:opacity-80 active:opacity-60"
          style={{ background: 'var(--color-surface-raised, rgba(122,158,126,0.12))' }}
        >
          Sélectionner une paroisse
        </Link>
      </div>
    </div>
  )
}
