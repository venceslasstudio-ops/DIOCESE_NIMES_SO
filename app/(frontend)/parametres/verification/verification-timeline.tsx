'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Hourglass, UserCheck, CheckCircle, X, Loader2 } from 'lucide-react'

interface RequestData {
  id: number
  status: 'en_attente' | 'en_traitement' | 'accepte' | 'refuse' | 'retire'
  createdAt?: string
  decidedAt?: string
  traitePar?: number | { id: number; nom?: string } | null
}

interface VerificationTimelineProps {
  request: RequestData
  canWithdraw: boolean
}

export function VerificationTimeline({ request, canWithdraw }: VerificationTimelineProps) {
  const router = useRouter()
  const [isWithdrawing, setIsWithdrawing] = useState(false)
  const [withdrawn, setWithdrawn] = useState(false)

  const handleWithdraw = async () => {
    if (!confirm('Retirer votre demande de vérification ?')) return
    setIsWithdrawing(true)
    try {
      const res = await fetch('/api/verification/withdraw', { method: 'POST' })
      if (res.ok) {
        setWithdrawn(true)
        router.refresh()
      }
    } catch {
      // ignore
    } finally {
      setIsWithdrawing(false)
    }
  }

  const createdDate = request.createdAt
    ? new Date(request.createdAt).toLocaleDateString('fr-FR')
    : ''

  const moderatorName =
    request.traitePar && typeof request.traitePar === 'object'
      ? (request.traitePar.nom ?? 'Un modérateur')
      : 'Un modérateur'

  const steps = [
    {
      key: 'en_attente',
      label: 'Reçu',
      active: request.status === 'en_attente' || request.status === 'en_traitement',
      done: true,
      icon: Hourglass,
      text: `Reçu le ${createdDate}. Un modérateur va l'examiner.`,
    },
    {
      key: 'en_traitement',
      label: 'En cours',
      active: request.status === 'en_traitement',
      done: request.status === 'en_traitement',
      icon: UserCheck,
      text:
        request.status === 'en_traitement'
          ? `En cours d'examen par ${moderatorName}.`
          : 'Examen par un modérateur.',
    },
    {
      key: 'decision',
      label: 'Décision',
      active: false,
      done: false,
      icon: CheckCircle,
      text: 'Accepté ou refusé avec motif.',
    },
  ]

  if (withdrawn) {
    return (
      <div className="rounded-xl border border-[var(--color-border)]/20 bg-[var(--color-surface)]/5 p-6">
        <p className="text-sm text-[var(--color-text-primary)]/70">Ta demande a été retirée.</p>
        <button
          onClick={() => {
            router.push('/parametres/verification/demande')
          }}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-[var(--color-background)]"
        >
          Refaire une demande
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <ol aria-label="Chronologie de votre demande de vérification" className="relative space-y-6">
        {steps.map((step, idx) => {
          const Icon = step.icon
          const isLast = idx === steps.length - 1
          return (
            <li key={step.key} className="flex items-start gap-4">
              <div className="flex flex-col items-center">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full border-2 ${
                    step.done || step.active
                      ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-background)]'
                      : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)]/40'
                  }`}
                  aria-current={step.active ? 'step' : undefined}
                >
                  <Icon size={16} aria-hidden="true" />
                </div>
                {!isLast ? (
                  <div
                    className={`mt-1 h-full min-h-[24px] w-0.5 ${
                      step.done ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-border)]'
                    }`}
                    aria-hidden="true"
                  />
                ) : null}
              </div>
              <div className="pt-1">
                <p
                  className={`text-sm font-medium ${
                    step.active || step.done
                      ? 'text-[var(--color-text-primary)]'
                      : 'text-[var(--color-text-primary)]/50'
                  }`}
                >
                  {step.label}
                </p>
                <p className="text-sm text-[var(--color-text-primary)]/70">{step.text}</p>
              </div>
            </li>
          )
        })}
      </ol>

      {canWithdraw ? (
        <div className="flex items-center gap-3 pt-2">
          <button
            onClick={() => {
              void handleWithdraw()
            }}
            disabled={isWithdrawing}
            className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
          >
            {isWithdrawing ? (
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
            ) : (
              <X size={16} aria-hidden="true" />
            )}
            Retirer ma demande
          </button>
        </div>
      ) : null}
    </div>
  )
}
