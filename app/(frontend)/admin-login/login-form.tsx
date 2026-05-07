'use client'

import { use, useState, useTransition, type SyntheticEvent } from 'react'

import { createBrowserClient } from '@/lib/supabase/client'

interface Props {
  searchParamsPromise: Promise<{ next?: string; error?: string }>
}

export function LoginForm({ searchParamsPromise }: Props) {
  const params = use(searchParamsPromise)
  const next = params.next ?? '/admin'
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'sent' | 'error'>('idle')
  const [pending, startTransition] = useTransition()

  const onSubmit = (e: SyntheticEvent) => {
    e.preventDefault()
    startTransition(async () => {
      const supabase = createBrowserClient()
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
        },
      })
      setStatus(error ? 'error' : 'sent')
    })
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center p-6">
      <h1 className="mb-2 text-2xl font-semibold">Connexion administration</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        Réservé aux prêtres, contributeurs et modérateurs des paroisses Nîmes Sud-Ouest.
      </p>

      {params.error === 'forbidden' ? (
        <div className="mb-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          Accès refusé : votre compte n&apos;a pas les droits administrateur.
        </div>
      ) : null}

      <form onSubmit={onSubmit} className="space-y-4">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Email</span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
            }}
            className="w-full rounded-md border px-3 py-2"
            disabled={pending || status === 'sent'}
            placeholder="vous@nimes-sud.catholique.fr"
          />
        </label>
        <button
          type="submit"
          disabled={pending || status === 'sent'}
          className="w-full rounded-md bg-primary px-3 py-2 text-primary-foreground disabled:opacity-50"
        >
          {pending ? 'Envoi…' : status === 'sent' ? 'Lien envoyé ✉' : 'Recevoir le lien'}
        </button>
      </form>

      {status === 'sent' ? (
        <p className="mt-4 text-sm text-muted-foreground">
          Vérifiez votre boîte mail. Le lien expire dans 1 heure.
        </p>
      ) : null}
      {status === 'error' ? (
        <p className="mt-4 text-sm text-destructive">
          Échec de l&apos;envoi. Réessayez ou contactez le diocèse.
        </p>
      ) : null}
    </main>
  )
}
