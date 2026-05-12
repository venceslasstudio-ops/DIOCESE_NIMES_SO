'use client'

import { Phone, Mail } from 'lucide-react'

import type { PublicProfileUser } from '@/lib/equipe/get-by-slug'
import { trackEvent } from '@/lib/analytics/plausible'

interface EapPublicContactProps {
  user: PublicProfileUser
}

const TITLES = new Set([
  'père',
  'mère',
  'pere',
  'p',
  'abbé',
  'abbe',
  'chanoine',
  'cardinal',
  'evêque',
  'eveque',
])

function extractPrenom(nom: string): string {
  const parts = nom.trim().split(/\s+/)
  const head = parts[0] ?? nom
  if (parts.length === 1) return head
  if (TITLES.has(head.toLowerCase())) {
    return parts[1] ?? head
  }
  return head
}

export function EapPublicContact({ user }: EapPublicContactProps) {
  const paroisse =
    user.paroissesAffichagePublic && user.paroissesAffichagePublic.length > 0
      ? user.paroissesAffichagePublic[0]
      : user.paroisse

  const email =
    paroisse && 'email' in paroisse ? (paroisse as { email?: string | null }).email : null
  const telephone =
    paroisse && 'telephone' in paroisse
      ? (paroisse as { telephone?: string | null }).telephone
      : null

  const prenom = extractPrenom(user.nom)

  const isPretre = user.categoriePastorale === 'pretre'

  if (!email && !telephone) {
    return null
  }

  const handleContactClick = (method: 'email' | 'phone') => {
    trackEvent('Equipe Contact Click', { slug: user.slug ?? 'unknown', method })
  }

  return (
    <aside
      aria-labelledby="contact-heading"
      className="rounded-xl bg-[var(--color-surface)] p-6 ring-1 ring-[var(--color-border)]/40"
    >
      <h2
        id="contact-heading"
        className="mb-4 text-lg font-semibold text-[var(--color-text-primary)]"
      >
        Contact
      </h2>
      <div className="flex flex-col gap-3">
        {email ? (
          <a
            href={
              isPretre
                ? `mailto:${email}`
                : `mailto:${email}?subject=Demande%20pour%20${encodeURIComponent(prenom)}`
            }
            onClick={() => {
              handleContactClick('email')
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-primary)] px-4 py-2.5 text-sm font-medium text-white hover:bg-[var(--color-primary)]/90 focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <Mail className="h-4 w-4" aria-hidden="true" />
            {isPretre ? `Joindre ${prenom} via sa paroisse` : `Écrire à l'équipe pastorale`}
          </a>
        ) : null}

        {telephone ? (
          <a
            href={`tel:${telephone.replace(/\s/g, '')}`}
            onClick={() => {
              handleContactClick('phone')
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-border)]/40 px-4 py-2.5 text-sm font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-border)]/20 focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <Phone className="h-4 w-4" aria-hidden="true" />
            {isPretre ? `Téléphone paroisse — ${telephone}` : `Téléphone paroisse — ${telephone}`}
          </a>
        ) : null}
      </div>
    </aside>
  )
}
