import type { Metadata } from 'next'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Inscription confirmée — Paroisse Nîmes Sud-Ouest',
  robots: { index: false },
}

export default function ConfirmationReussiePage() {
  return (
    <main className="mx-auto max-w-md px-4 py-16 text-center">
      <p className="mb-4 text-5xl" aria-hidden="true">
        🎉
      </p>
      <h1 className="font-display mb-3 text-2xl font-bold text-stone-900 dark:text-stone-50">
        Ton inscription est confirmée !
      </h1>
      <p className="mb-8 text-stone-600 dark:text-stone-400">
        Merci ! Tu recevras désormais la newsletter paroissiale chaque semaine.
      </p>
      <Link
        href="/"
        className="inline-block rounded-lg bg-violet-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-violet-700"
      >
        Retour à l&apos;accueil
      </Link>
    </main>
  )
}
