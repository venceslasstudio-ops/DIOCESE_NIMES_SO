'use client'

import { trackEvent } from '../../lib/analytics/plausible'
import type { DemarcheContact } from '../../lib/demarches/get-contact-for-paroisse'

interface NotSureBlockProps {
  /** Contact générique permanence — résolu en amont par la page hub. */
  contact: DemarcheContact
  /** Slug paroisse présélectionnée pour propager dans le lien équipe. */
  paroisseSlug?: string | null
}

export function NotSureBlock({ contact, paroisseSlug }: NotSureBlockProps) {
  const equipeHref = paroisseSlug
    ? `/equipe?paroisse=${encodeURIComponent(paroisseSlug)}`
    : '/equipe'

  return (
    <section
      aria-labelledby="not-sure-heading"
      className="rounded-2xl border border-[var(--color-border)]/30 bg-[var(--color-primary)]/5 p-6 md:p-8"
    >
      <h2 id="not-sure-heading" className="font-display text-xl font-semibold md:text-2xl">
        Vous ne trouvez pas&nbsp;?
      </h2>
      <p className="mt-2 max-w-2xl text-sm text-[var(--color-text-primary)]/85 md:text-base">
        Vous ne savez pas quelle démarche correspond à votre situation&nbsp;? Vous pouvez nous
        écrire ou appeler — quelqu&apos;un vous répondra.
      </p>

      <div className="mt-4 flex flex-wrap gap-3">
        {contact.email ? (
          <a
            href={`mailto:${contact.email}`}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2"
            data-cta="not-sure-mail"
            onClick={() => {
              trackEvent('Demarche Contact Click', { method: 'mail', paroisse: contact.label })
            }}
          >
            <span aria-hidden="true">✉</span>
            Écrire au prêtre
          </a>
        ) : null}
        {contact.tel ? (
          <a
            href={`tel:${contact.tel.replace(/\s+/g, '')}`}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-primary)] px-4 py-2 text-sm font-medium text-[var(--color-primary)] transition-colors hover:bg-[var(--color-primary)]/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2"
            data-cta="not-sure-tel"
            onClick={() => {
              trackEvent('Demarche Contact Click', { method: 'tel', paroisse: contact.label })
            }}
          >
            <span aria-hidden="true">📞</span>
            Appeler {contact.label}
          </a>
        ) : null}
        <a
          href={equipeHref}
          className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-[var(--color-primary)] underline-offset-4 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2"
        >
          Voir l&apos;équipe
          <span aria-hidden="true">→</span>
        </a>
      </div>
    </section>
  )
}
