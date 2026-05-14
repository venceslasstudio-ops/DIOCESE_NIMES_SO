'use client'

import { useSearchParams } from 'next/navigation'
import { useTransition } from 'react'

export function UrgentContactFeedback() {
  const searchParams = useSearchParams()
  const [isPending] = useTransition()

  const submitted = searchParams.get('submitted')
  const error = searchParams.get('error')

  if (submitted) {
    return (
      <div role="alert" className="rounded-md bg-green-50 p-3 text-sm text-green-800">
        Votre message a bien été envoyé. Un prêtre vous rappellera rapidement.
      </div>
    )
  }

  if (error) {
    const msg =
      error === 'rate_limit'
        ? 'Trop de demandes. Si urgent, appelez directement le 06 08 93 81 07.'
        : 'Une erreur est survenue. Veuillez réessayer ou appeler directement.'
    return (
      <div
        role="alert"
        className="rounded-md bg-red-50 p-3 text-sm text-red-800"
        aria-live="polite"
      >
        {msg}
      </div>
    )
  }

  if (isPending) {
    return (
      <div className="rounded-md bg-stone-50 p-3 text-sm text-stone-600">Envoi en cours...</div>
    )
  }

  return null
}
