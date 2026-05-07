'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

import { Button } from '@/components/ui/button'
import { CguAcceptance } from './cgu-acceptance'
import { ParishCard } from './parish-card'

interface Paroisse {
  slug: string
  nom: string
}

interface OnboardingFlowProps {
  paroisses: Paroisse[]
  next: string
  cguVersion: string
  confidentialiteVersion: string
}

export function OnboardingFlow({
  paroisses,
  next,
  cguVersion,
  confidentialiteVersion,
}: OnboardingFlowProps) {
  const router = useRouter()
  const [step, setStep] = useState<1 | 2>(1)
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null)
  const [cguAccepted, setCguAccepted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const canContinueStep1 = selectedSlug !== null
  const canContinueStep2 = cguAccepted

  async function handleSubmit() {
    if (!selectedSlug || !cguAccepted) return
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/onboarding/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paroisseSlug: selectedSlug,
          cguVersion,
          confidentialiteVersion,
        }),
      })
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string }
        throw new Error(body.error ?? "Erreur lors de l'enregistrement.")
      }
      router.replace(next)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue.')
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Indicateur d'étapes */}
      <div className="flex items-center gap-2" aria-label={`Étape ${String(step)} sur 2`}>
        <div
          className={`h-1.5 flex-1 rounded-full transition-colors ${step >= 1 ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-border)]/40'}`}
        />
        <div
          className={`h-1.5 flex-1 rounded-full transition-colors ${step >= 2 ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-border)]/40'}`}
        />
      </div>

      {step === 1 ? (
        <div className="space-y-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[var(--color-text-primary)]">
              Quelle est votre paroisse ?
            </h2>
            <p className="mt-1 text-sm text-[var(--color-text-primary)]/60">
              Vous pourrez en changer dans vos paramètres.
            </p>
          </div>

          <div
            role="radiogroup"
            aria-label="Sélectionner votre paroisse principale"
            className="space-y-2"
          >
            {paroisses.map((p) => (
              <ParishCard
                key={p.slug}
                slug={p.slug}
                nom={p.nom}
                selected={selectedSlug === p.slug}
                onSelect={setSelectedSlug}
              />
            ))}
          </div>

          <Button
            type="button"
            className="h-12 w-full bg-[var(--color-primary)] text-[var(--color-background)] hover:bg-[var(--color-primary)]/90"
            disabled={!canContinueStep1}
            onClick={() => {
              setStep(2)
            }}
            aria-disabled={!canContinueStep1}
          >
            Continuer
          </Button>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="space-y-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-[var(--color-text-primary)]">
              Dernière étape
            </h2>
            <p className="mt-1 text-sm text-[var(--color-text-primary)]/60">
              Veuillez accepter les conditions avant de continuer.
            </p>
          </div>

          <CguAcceptance checked={cguAccepted} onChange={setCguAccepted} />

          {error !== null ? (
            <p role="alert" className="text-sm text-red-400">
              {error}
            </p>
          ) : null}

          <div className="flex gap-3">
            <Button
              type="button"
              variant="ghost"
              className="h-12 flex-1"
              onClick={() => {
                setStep(1)
              }}
              disabled={loading}
            >
              Retour
            </Button>
            <Button
              type="button"
              className="h-12 flex-1 bg-[var(--color-primary)] text-[var(--color-background)] hover:bg-[var(--color-primary)]/90"
              disabled={!canContinueStep2 || loading}
              onClick={() => {
                void handleSubmit()
              }}
              aria-disabled={!canContinueStep2 || loading}
            >
              {loading ? 'Enregistrement…' : 'Continuer'}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
