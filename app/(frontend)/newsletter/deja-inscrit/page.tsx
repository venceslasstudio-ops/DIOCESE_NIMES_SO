import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Déjà inscrit — Paroisse Nîmes Sud-Ouest',
  robots: { index: false },
}

export default function DejaInscritPage() {
  return (
    <main className="mx-auto max-w-md px-4 py-16 text-center">
      <p className="text-5xl mb-4" aria-hidden="true">✨</p>
      <h1 className="font-display text-2xl font-bold text-stone-900 dark:text-stone-50 mb-3">
        Tu es déjà inscrit !
      </h1>
      <p className="text-stone-600 dark:text-stone-400 mb-8">
        Tu reçois déjà notre newsletter. Merci pour ta fidélité !
      </p>
      <Link
        href="/"
        className="inline-block rounded-lg bg-violet-600 px-6 py-3 text-sm font-semibold text-white hover:bg-violet-700 transition-colors"
      >
        Retour à l&apos;accueil
      </Link>
    </main>
  )
}
