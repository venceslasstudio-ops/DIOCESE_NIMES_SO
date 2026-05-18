'use client'

import { useState } from 'react'
import { z } from 'zod'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

const emailSchema = z.email()

export default function LienInvalidePage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function resend(e: React.SyntheticEvent) {
    e.preventDefault()
    setError('')

    const parsed = emailSchema.safeParse(email)
    if (!parsed.success) {
      setError('Email invalide.')
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          source: 'page newsletter',
          consentChecked: true,
        }),
      })
      if (res.ok) {
        setSent(true)
      } else {
        const json: { error?: string } = await res.json()
        setError(json.error ?? 'Une erreur est survenue.')
      }
    } catch {
      setError('Impossible de contacter le serveur.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="mx-auto max-w-md px-4 py-16 text-center">
      <p className="mb-4 text-5xl" aria-hidden="true">
        ⏳
      </p>
      <h1 className="font-display mb-3 text-2xl font-bold text-stone-900 dark:text-stone-50">
        Lien expiré ou invalide
      </h1>
      <p className="mb-6 text-stone-600 dark:text-stone-400">
        Le lien de confirmation a expiré (valable 24 h) ou est invalide. Saisis ton email pour
        recevoir un nouveau lien.
      </p>

      {sent ? (
        <div
          role="status"
          aria-live="polite"
          className="mb-4 rounded-xl border border-violet-200 bg-violet-50 p-4 dark:bg-violet-950/20"
        >
          <p className="text-violet-800 dark:text-violet-300">
            ✉️ Un nouveau lien a été envoyé. Vérifie ta boîte mail.
          </p>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            void resend(e)
          }}
          noValidate
          className="flex flex-col gap-3 text-left"
        >
          <label
            htmlFor="nl-resend-email"
            className="text-sm font-medium text-stone-700 dark:text-stone-300"
          >
            Email
          </label>
          <input
            id="nl-resend-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
            }}
            aria-describedby={error ? 'nl-resend-error' : undefined}
            className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:ring-2 focus:ring-violet-500 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
            required
          />
          {error ? (
            <p id="nl-resend-error" role="alert" className="text-sm text-red-600 dark:text-red-400">
              {error}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-violet-700 disabled:opacity-60"
          >
            {loading ? 'Envoi en cours…' : 'Renvoyer le lien'}
          </button>
        </form>
      )}

      <Link href="/" className="mt-8 inline-block text-sm text-stone-500 underline">
        Retour à l&apos;accueil
      </Link>
    </main>
  )
}
