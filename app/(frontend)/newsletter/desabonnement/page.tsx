'use client'

import { use, useState } from 'react'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

interface PageProps {
  searchParams: Promise<{ token?: string; email?: string }>
}

export default function DesabonnementPage({ searchParams }: PageProps) {
  const params = use(searchParams)
  const { token, email } = params

  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function confirm() {
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/newsletter/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ token, email }),
      })
      const json: { ok?: boolean; error?: string } = await res.json()
      if (res.ok && json.ok) {
        setDone(true)
      } else {
        setError(json.error ?? 'Une erreur est survenue. Réessaie ou contacte-nous.')
      }
    } catch {
      setError('Impossible de contacter le serveur.')
    } finally {
      setLoading(false)
    }
  }

  if (!token || !email) {
    return (
      <main className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="mb-4 text-5xl" aria-hidden="true">
          ❌
        </p>
        <h1 className="font-display mb-3 text-xl font-bold text-stone-900 dark:text-stone-50">
          Lien invalide
        </h1>
        <Link href="/" className="text-sm text-violet-600 underline">
          Retour à l&apos;accueil
        </Link>
      </main>
    )
  }

  if (done) {
    return (
      <main className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="mb-4 text-5xl" aria-hidden="true">
          👋
        </p>
        <h1 className="font-display mb-3 text-2xl font-bold text-stone-900 dark:text-stone-50">
          Désabonnement confirmé
        </h1>
        <p className="mb-8 text-stone-600 dark:text-stone-400">
          Tu ne recevras plus notre newsletter. Tu peux te réinscrire à tout moment.
        </p>
        <Link href="/newsletter" className="text-sm text-violet-600 underline">
          Se réinscrire
        </Link>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-md px-4 py-16 text-center">
      <p className="mb-4 text-5xl" aria-hidden="true">
        📭
      </p>
      <h1 className="font-display mb-3 text-2xl font-bold text-stone-900 dark:text-stone-50">
        Confirmer le désabonnement
      </h1>
      <p className="mb-6 text-stone-600 dark:text-stone-400">
        Confirme pour ne plus recevoir la newsletter de la Paroisse Nîmes Sud-Ouest.
      </p>

      {error ? (
        <p role="alert" className="mb-4 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : null}

      <button
        onClick={() => {
          void confirm()
        }}
        disabled={loading}
        className="rounded-lg bg-stone-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-stone-800 disabled:opacity-60"
      >
        {loading ? 'Traitement…' : 'Confirmer le désabonnement'}
      </button>

      <div className="mt-6">
        <Link href="/" className="text-sm text-stone-500 underline">
          Annuler — garder l&apos;inscription
        </Link>
      </div>
    </main>
  )
}
