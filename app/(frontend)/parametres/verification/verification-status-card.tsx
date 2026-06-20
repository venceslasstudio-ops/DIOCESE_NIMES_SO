'use client'

import { useRouter } from 'next/navigation'
import {
  MessageCircle,
  Heart,
  CalendarDays,
  Mail,
  Church,
  HandHeart,
  ShieldCheck,
  Hourglass,
  RefreshCw,
} from 'lucide-react'

interface VerificationStatusCardProps {
  status: 'unverified' | 'verified' | 'rejected' | 'withdrawn'
  decidedAt?: string
  motifRefus?: string
}

const BENEFITS = [
  { icon: MessageCircle, text: 'Commenter et réagir aux contenus' },
  { icon: Heart, text: 'Soumettre des intentions de prière publiques' },
  { icon: CalendarDays, text: "S'inscrire aux événements" },
  { icon: Mail, text: 'Recevoir et envoyer des messages privés' },
  { icon: Church, text: 'Apparaître dans la vie de la paroisse (consentement requis)' },
  { icon: HandHeart, text: 'Prendre des missions de bénévolat' },
]

export function VerificationStatusCard({
  status,
  decidedAt,
  motifRefus,
}: VerificationStatusCardProps) {
  const router = useRouter()

  if (status === 'verified') {
    const date = decidedAt ? new Date(decidedAt).toLocaleDateString('fr-FR') : ''
    return (
      <div className="rounded-xl border border-[var(--color-border)]/20 bg-[var(--color-surface)]/5 p-6">
        <div className="mb-4 flex items-center gap-3">
          <ShieldCheck className="h-6 w-6 text-green-600" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">Compte vérifié</h2>
        </div>
        <p className="text-sm text-[var(--color-text-primary)]/70">
          Votre compte est vérifié depuis le {date}. Vous avez accès à toutes les fonctionnalités de
          la communauté.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {BENEFITS.map((b) => (
            <span
              key={b.text}
              className="flex items-center gap-2 rounded-lg border border-[var(--color-border)]/10 px-3 py-2 text-sm text-[var(--color-text-primary)]/70"
            >
              <b.icon size={16} aria-hidden="true" />
              {b.text}
            </span>
          ))}
        </div>
      </div>
    )
  }

  if (status === 'rejected') {
    const date = decidedAt ? new Date(decidedAt).toLocaleDateString('fr-FR') : ''
    return (
      <div className="rounded-xl border border-[var(--color-border)]/20 bg-[var(--color-surface)]/5 p-6">
        <div className="mb-4 flex items-center gap-3">
          <Hourglass className="h-6 w-6 text-amber-600" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
            Demande refusée
          </h2>
        </div>
        <p className="text-sm text-[var(--color-text-primary)]/70">
          Votre demande du {date} a été refusée.
        </p>
        {motifRefus ? (
          <div className="mt-3 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
            <span className="font-medium">Motif :</span> {motifRefus}
          </div>
        ) : null}
        <p className="mt-3 text-sm text-[var(--color-text-primary)]/70">
          Vous pouvez refaire une demande après avoir corrigé les informations et attendu le délai
          de 48 heures.
        </p>
        <div className="mt-4">
          <button
            onClick={() => {
              router.push('/parametres/verification/demande')
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-[var(--color-background)]"
          >
            <RefreshCw size={16} aria-hidden="true" />
            Refaire une demande
          </button>
        </div>
      </div>
    )
  }

  if (status === 'withdrawn') {
    return (
      <div className="rounded-xl border border-[var(--color-border)]/20 bg-[var(--color-surface)]/5 p-6">
        <div className="mb-4 flex items-center gap-3">
          <Hourglass className="h-6 w-6 text-[var(--color-text-primary)]/50" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
            Demande retirée
          </h2>
        </div>
        <p className="text-sm text-[var(--color-text-primary)]/70">
          Vous avez retiré votre demande de vérification. Vous pouvez en refaire une à tout moment.
        </p>
        <div className="mt-4">
          <button
            onClick={() => {
              router.push('/parametres/verification/demande')
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-[var(--color-background)]"
          >
            Refaire une demande
          </button>
        </div>
      </div>
    )
  }

  // unverified
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[var(--color-border)]/20 bg-[var(--color-surface)]/5 p-6">
        <h2 className="mb-3 text-lg font-semibold text-[var(--color-text-primary)]">
          Pourquoi se faire vérifier ?
        </h2>
        <p className="mb-4 text-sm text-[var(--color-text-primary)]/70">
          La vérification permet de garantir une communauté de confiance. En tant que membre
          vérifié, vous accédez à toutes les fonctionnalités interactives.
        </p>
        <ul className="space-y-2">
          {BENEFITS.map((b) => (
            <li
              key={b.text}
              className="flex items-center gap-3 text-sm text-[var(--color-text-primary)]/80"
            >
              <b.icon
                size={18}
                className="shrink-0 text-[var(--color-primary)]"
                aria-hidden="true"
              />
              {b.text}
            </li>
          ))}
        </ul>
        <div className="mt-6">
          <button
            onClick={() => {
              router.push('/parametres/verification/demande')
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-[var(--color-background)]"
          >
            Faire vérifier mon compte
          </button>
        </div>
      </div>
    </div>
  )
}
