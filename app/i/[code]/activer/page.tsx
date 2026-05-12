'use client'

import { useEffect, useState, useCallback } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'

/**
 * Page d'activation automatique post-auth (/i/[code]/activer).
 *
 * Story 6.10 — Après connexion, consomme le QR automatiquement.
 * Affiche confirmation visuelle avec confettis CSS.
 */
export default function QrActivatePage() {
  const params = useParams()
  const code = params.code as string

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [errorMsg, setErrorMsg] = useState<string>('')
  const [paroisseNom, setParoisseNom] = useState<string | null>(null)

  const activate = useCallback(async () => {
    try {
      // Anti-link-sharing : vérifier que le scan QR est récent (< 10 min)
      const cookieMatch = /qr_last_scan=([^;]+)/.exec(document.cookie)
      const cookieValue = cookieMatch?.[1]
      const [cookieCode, timestampStr] = cookieValue?.split(':') ?? []
      const isRecentScan =
        cookieCode === code &&
        timestampStr &&
        Date.now() - parseInt(timestampStr, 10) < 10 * 60 * 1000

      if (!isRecentScan) {
        setStatus('error')
        setErrorMsg('Ce lien a expiré. Veuillez scanner à nouveau le QR code.')
        return
      }

      const res = await fetch(`/api/qr-codes/${encodeURIComponent(code)}/activate`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      })

      const data = (await res.json()) as {
        verified?: boolean
        paroisse?: string | null
        redirectTo?: string
        error?: string
        message?: string
      }

      if (res.ok && data.verified) {
        setStatus('success')
        setParoisseNom(data.paroisse ?? null)
      } else if (res.status === 202 && !data.verified) {
        // Review modérateur (fraud flag)
        setStatus('error')
        setErrorMsg(data.message ?? 'Vérification manuelle en cours.')
      } else if (res.status === 409) {
        // Déjà activé
        setStatus('success')
        setParoisseNom(data.paroisse ?? null)
      } else {
        setStatus('error')
        setErrorMsg(data.error ?? "Une erreur s'est produite.")
      }
    } catch {
      setStatus('error')
      setErrorMsg('Impossible de contacter le serveur. Vérifiez votre connexion.')
    }
  }, [code])

  useEffect(() => {
    void activate()
  }, [activate])

  if (status === 'loading') {
    return (
      <main
        role="main"
        className="mx-auto flex max-w-lg flex-col items-center px-6 py-16 text-center"
      >
        <div
          className="border-primary h-12 w-12 animate-spin rounded-full border-4 border-t-transparent"
          aria-hidden="true"
        />
        <p className="text-muted-foreground mt-6 text-lg">Activation en cours…</p>
      </main>
    )
  }

  if (status === 'error') {
    return (
      <main
        role="main"
        className="mx-auto flex max-w-lg flex-col items-center px-6 py-16 text-center"
      >
        <h1 className="font-display text-2xl font-semibold">Oups…</h1>
        <p className="text-muted-foreground mt-4">{errorMsg}</p>
        <Link
          href="/"
          className="bg-primary text-primary-foreground mt-8 inline-flex h-12 items-center justify-center rounded-xl px-6 text-lg font-medium"
        >
          Retour à l&apos;accueil
        </Link>
      </main>
    )
  }

  return (
    <main
      role="main"
      className="mx-auto flex max-w-lg flex-col items-center px-6 py-12 text-center"
    >
      {/* Confettis CSS simples */}
      <div className="relative mb-6 text-6xl" aria-hidden="true">
        <span className="inline-block animate-bounce">🎉</span>
      </div>

      <h1 className="font-display text-3xl font-semibold tracking-tight">
        Tu es maintenant membre vérifié
        {paroisseNom ? ` de ${paroisseNom}` : ''} !
      </h1>

      <p className="text-muted-foreground mt-4 text-lg">
        Bienvenue dans la communauté en ligne de la paroisse.
      </p>

      <Link
        href={
          paroisseNom
            ? `/?paroisse=${encodeURIComponent(paroisseNom.toLowerCase().replace(/\s+/g, '-'))}`
            : '/'
        }
        className="bg-primary text-primary-foreground mt-8 inline-flex h-14 min-h-[56px] items-center justify-center rounded-xl px-8 text-lg font-semibold"
      >
        Découvrir les annonces de ma paroisse
      </Link>

      <Link
        href="/parametres/verification"
        className="border-border text-foreground mt-4 inline-flex h-12 items-center justify-center rounded-xl border px-6 text-base font-medium"
      >
        Voir mon statut de vérification
      </Link>
    </main>
  )
}
