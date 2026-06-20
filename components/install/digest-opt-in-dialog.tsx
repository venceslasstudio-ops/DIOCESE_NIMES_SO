'use client'

import { useState } from 'react'
import Link from 'next/link'

import { trackEvent } from '@/lib/analytics/plausible'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'

interface Props {
  open: boolean
  onClose: () => void
  userId?: string
}

type State = 'idle' | 'loading' | 'success' | 'error'

/**
 * Double opt-in dialog for the weekly email digest.
 *
 * - Connected users: 1-click POST to /api/preferences/notifications
 * - Anonymous users: email + name form → POST /api/newsletter/subscribe
 *   (story 5.7 dependency — form hidden in v1 if that endpoint is unavailable)
 */
export function DigestOptInDialog({ open, onClose, userId }: Props) {
  const [state, setState] = useState<State>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const [email, setEmail] = useState('')
  const [nom, setNom] = useState('')

  const isConnected = Boolean(userId)

  async function handleConnectedOptIn() {
    setState('loading')
    setErrorMsg('')
    try {
      const res = await fetch('/api/preferences/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ digestEmail: { enabled: true }, emailDigestOptIn: true }),
      })
      if (!res.ok) throw new Error('Erreur serveur')
      setState('success')
      trackEvent('Digest Opt-in From iOS Prompt', { method: 'connected' })
    } catch {
      setState('error')
      setErrorMsg('Une erreur est survenue. Réessayez dans un instant.')
    }
  }

  async function handleAnonymousOptIn(e: React.SyntheticEvent) {
    e.preventDefault()
    if (!email || !nom) return
    setState('loading')
    setErrorMsg('')
    try {
      const res = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, nom }),
      })
      if (!res.ok) throw new Error('Erreur serveur')
      setState('success')
      trackEvent('Digest Opt-in From iOS Prompt', { method: 'anonymous' })
    } catch {
      setState('error')
      setErrorMsg('Une erreur est survenue. Vérifiez votre adresse email.')
    }
  }

  function renderBody() {
    if (state === 'success') {
      return (
        <div className="flex flex-col items-center gap-3 py-4 text-center">
          <span className="text-4xl" aria-label="Succès">
            ✅
          </span>
          <p className="font-semibold text-zinc-900 dark:text-zinc-100">
            Vous recevrez le digest chaque mercredi !
          </p>
          <Link
            href="/parametres/notifications"
            className="text-primary text-sm underline hover:no-underline"
            onClick={onClose}
          >
            Gérer les paramètres
          </Link>
        </div>
      )
    }

    if (isConnected) {
      return (
        <div className="py-2">
          {state === 'error' ? (
            <p role="alert" className="mb-3 text-sm text-red-600 dark:text-red-400">
              {errorMsg}
            </p>
          ) : null}
          <button
            onClick={() => {
              void handleConnectedOptIn()
            }}
            disabled={state === 'loading'}
            className="bg-primary hover:bg-primary/90 focus-visible:outline-primary w-full rounded-xl py-3 text-sm font-semibold text-white transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60"
          >
            {state === 'loading' ? 'Activation…' : 'Activer le digest'}
          </button>
        </div>
      )
    }

    return (
      <form
        onSubmit={(e) => {
          void handleAnonymousOptIn(e)
        }}
        className="space-y-3 py-2"
      >
        {state === 'error' ? (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {errorMsg}
          </p>
        ) : null}
        <div>
          <label
            htmlFor="digest-nom"
            className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300"
          >
            Prénom ou nom
          </label>
          <input
            id="digest-nom"
            type="text"
            required
            value={nom}
            onChange={(e) => {
              setNom(e.target.value)
            }}
            placeholder="Marie Dupont"
            className="focus:border-primary focus:ring-primary w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:ring-1 focus:outline-none dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100"
          />
        </div>
        <div>
          <label
            htmlFor="digest-email"
            className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300"
          >
            Adresse email
          </label>
          <input
            id="digest-email"
            type="email"
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
            }}
            placeholder="marie@example.com"
            className="focus:border-primary focus:ring-primary w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:ring-1 focus:outline-none dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100"
          />
        </div>
        <button
          type="submit"
          disabled={state === 'loading'}
          className="bg-primary hover:bg-primary/90 focus-visible:outline-primary w-full rounded-xl py-3 text-sm font-semibold text-white transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60"
        >
          {state === 'loading' ? 'Inscription…' : 'Recevoir le digest'}
        </button>
      </form>
    )
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) onClose()
      }}
    >
      <DialogContent className="max-w-sm" aria-describedby="digest-dialog-desc">
        <DialogHeader>
          <DialogTitle>Recevoir le digest hebdomadaire</DialogTitle>
        </DialogHeader>

        <p id="digest-dialog-desc" className="text-sm text-zinc-500 dark:text-zinc-400">
          Chaque mercredi, un résumé de la semaine de vos paroisses directement dans votre boîte
          mail.
        </p>

        {renderBody()}
      </DialogContent>
    </Dialog>
  )
}
