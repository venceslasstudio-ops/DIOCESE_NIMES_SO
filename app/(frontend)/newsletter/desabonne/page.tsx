import type { Metadata } from 'next'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Désabonnement confirmé — Paroisse Nîmes Sud-Ouest',
  robots: { index: false },
}

export default function DesabonnePage() {
  return (
    <main className="mx-auto max-w-md px-4 py-16 text-center">
      <p className="mb-4 text-5xl" aria-hidden="true">
        👋
      </p>
      <h1 className="font-display mb-3 text-2xl font-bold text-stone-900 dark:text-stone-50">
        Désabonnement confirmé
      </h1>
      <p className="mb-8 text-stone-600 dark:text-stone-400">
        Tu ne recevras plus notre newsletter. Tu peux te réinscrire à tout moment si tu changes
        d&apos;avis.
      </p>
      <div className="flex flex-col justify-center gap-3 sm:flex-row">
        <Link
          href="/newsletter"
          className="inline-block rounded-lg border border-violet-600 px-5 py-2.5 text-sm font-semibold text-violet-600 transition-colors hover:bg-violet-50 dark:hover:bg-violet-950/20"
        >
          Se réinscrire
        </Link>
        <Link
          href="/"
          className="inline-block rounded-lg bg-stone-100 px-5 py-2.5 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700"
        >
          Retour à l&apos;accueil
        </Link>
      </div>
    </main>
  )
}
