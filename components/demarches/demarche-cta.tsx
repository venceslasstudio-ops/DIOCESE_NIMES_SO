'use client'

import type { DemarcheQuiContacter } from '@/lib/demarches/schema'
import { trackEvent } from '@/lib/analytics/plausible'

interface ParoisseInfo {
  nom: string
  telephone: string | null
  email: string | null
}

interface DemarcheCtaProps {
  demarcheSlug: string
  demarcheTitre: string
  quiContacter: DemarcheQuiContacter
  paroisse: ParoisseInfo | null
  /** Numéro de téléphone d'urgence obsèques (fallback si non fourni par settings). */
  urgencyPhone?: string
}

function MailtoButton({
  email,
  label,
  subject,
  slug,
  paroisseNom,
}: {
  email: string
  label: string
  subject: string
  slug: string
  paroisseNom: string
}) {
  const href = `mailto:${email}?subject=${encodeURIComponent(subject)}`
  return (
    <a
      href={href}
      className="inline-flex items-center justify-center rounded-lg bg-[var(--color-primary)] px-5 py-3 text-sm font-semibold text-white hover:bg-[var(--color-primary)]/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2"
      onClick={() => {
        trackEvent('Demarche CTA Mailto Click', { slug, paroisse: paroisseNom })
      }}
    >
      {label}
    </a>
  )
}

function TelButton({
  tel,
  label,
  slug,
  paroisseNom,
  variant = 'primary',
}: {
  tel: string
  label: string
  slug: string
  paroisseNom: string
  variant?: 'primary' | 'secondary' | 'urgent'
}) {
  const href = `tel:${tel.replace(/\s/g, '')}`
  const base =
    variant === 'urgent'
      ? 'bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-600'
      : variant === 'secondary'
        ? 'border-2 border-[var(--color-primary)] text-[var(--color-primary)] bg-transparent hover:bg-[var(--color-primary)]/5 focus-visible:ring-[var(--color-primary)]'
        : 'bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary)]/90 focus-visible:ring-[var(--color-primary)]'

  return (
    <a
      href={href}
      className={[
        'inline-flex items-center justify-center rounded-lg px-5 py-3 text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
        base,
      ].join(' ')}
      onClick={() => {
        if (variant === 'urgent') {
          trackEvent('Demarche Urgent Tel Click', { slug })
        } else {
          trackEvent('Demarche CTA Tel Click', { slug, paroisse: paroisseNom })
        }
      }}
    >
      {label}
    </a>
  )
}

function PretreCta({ demarcheSlug, demarcheTitre, paroisse }: DemarcheCtaProps) {
  if (!paroisse) {
    return (
      <div className="rounded-lg border border-dashed border-[var(--color-border)] p-5 text-center">
        <p className="text-sm text-[var(--color-text-primary)]/80">
          Choisis d&apos;abord une paroisse pour voir les contacts
        </p>
        <p className="mt-1 text-xs text-[var(--color-text-primary)]/60" aria-hidden="true">
          ↑ utilise le sélecteur ci-dessus
        </p>
      </div>
    )
  }

  const subject = `Demande — ${demarcheTitre}`
  const tel = paroisse.telephone
  const email = paroisse.email
  const paroisseNom = paroisse.nom

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      {email ? (
        <MailtoButton
          email={email}
          label={`Contacter le prêtre de ${paroisseNom}`}
          subject={subject}
          slug={demarcheSlug}
          paroisseNom={paroisseNom}
        />
      ) : null}
      {tel ? (
        <TelButton
          tel={tel}
          label={`Téléphoner — ${tel}`}
          slug={demarcheSlug}
          paroisseNom={paroisseNom}
          variant="secondary"
        />
      ) : null}
    </div>
  )
}

function EapCta({ demarcheSlug, demarcheTitre, paroisse }: DemarcheCtaProps) {
  if (!paroisse?.email) {
    return (
      <div className="rounded-lg border border-dashed border-[var(--color-border)] p-5 text-center">
        <p className="text-sm text-[var(--color-text-primary)]/80">
          Choisis d&apos;abord une paroisse pour voir les contacts
        </p>
      </div>
    )
  }

  return (
    <MailtoButton
      email={paroisse.email}
      label="Écrire à l'équipe pastorale"
      subject={`Demande — ${demarcheTitre}`}
      slug={demarcheSlug}
      paroisseNom={paroisse.nom}
    />
  )
}

function PermanenceCta({ demarcheSlug, paroisse }: DemarcheCtaProps) {
  if (!paroisse?.telephone) {
    return (
      <div className="rounded-lg border border-dashed border-[var(--color-border)] p-5 text-center">
        <p className="text-sm text-[var(--color-text-primary)]/80">
          Choisis d&apos;abord une paroisse pour voir les contacts
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <TelButton
        tel={paroisse.telephone}
        label="Appeler la permanence"
        slug={demarcheSlug}
        paroisseNom={paroisse.nom}
        variant="primary"
      />
      {paroisse.email ? (
        <MailtoButton
          email={paroisse.email}
          label="Écrire"
          subject="Demande de contact"
          slug={demarcheSlug}
          paroisseNom={paroisse.nom}
        />
      ) : null}
    </div>
  )
}

function UrgenceObsequesCta({
  demarcheSlug,
  paroisse,
  urgencyPhone = '06 08 93 81 07',
}: DemarcheCtaProps) {
  const tel = urgencyPhone
  const paroisseNom = paroisse?.nom ?? ''

  return (
    <div className="space-y-3">
      <TelButton
        tel={tel}
        label={`Appeler le ${tel}`}
        slug={demarcheSlug}
        paroisseNom={paroisseNom}
        variant="urgent"
      />
      <p className="text-sm text-[var(--color-text-primary)]/80">
        Disponible 24h/24. Vous pouvez aussi joindre votre paroisse en heures ouvrées.
      </p>
      {paroisse?.telephone ? (
        <div className="pt-1">
          <TelButton
            tel={paroisse.telephone}
            label={`Joindre ${paroisse.nom}`}
            slug={demarcheSlug}
            paroisseNom={paroisse.nom}
            variant="secondary"
          />
        </div>
      ) : null}
    </div>
  )
}

export function DemarcheCta(props: DemarcheCtaProps) {
  const { quiContacter } = props

  switch (quiContacter) {
    case 'pretre':
      return <PretreCta {...props} />
    case 'eap':
      return <EapCta {...props} />
    case 'permanence':
      return <PermanenceCta {...props} />
    case 'urgence-obseques':
      return <UrgenceObsequesCta {...props} />
    default: {
      const _exhaustive: never = quiContacter
      return _exhaustive
    }
  }
}
