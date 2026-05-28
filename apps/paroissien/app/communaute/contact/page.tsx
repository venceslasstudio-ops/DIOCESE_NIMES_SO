import type { Metadata } from 'next'

import { Wordmark } from '@/components/design-system/primitives'
import { getAllParoisses } from '@/lib/data/get-paroisses'
import { getCurrentUser } from '@/lib/auth/get-current-user'

import { ContactForm } from './contact-form'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Contacter une paroisse — Nîmes Sud-Ouest',
  description:
    'Adressez votre demande à l&apos;équipe paroissiale de votre paroisse. Réponse sous 48 h ouvrées.',
}

export default async function ContactPage() {
  const [paroisses, user] = await Promise.all([getAllParoisses(), getCurrentUser()])

  return (
    <div className="par-page">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '8px 0 4px',
        }}
      >
        <Wordmark />
        <span style={{ marginLeft: 'auto' }} className="micro">
          Contact
        </span>
      </div>

      <h1 className="par-section-title">Écrire à votre paroisse</h1>
      <p
        style={{
          padding: '0 0 16px',
          fontSize: 14,
          color: 'var(--c-text-muted)',
          lineHeight: 1.55,
        }}
      >
        Une question pour le prêtre, l&apos;équipe d&apos;accueil ou un service paroissial ?
        Adressez votre message ci-dessous. Réponse sous 48&nbsp;h ouvrées.
      </p>

      <div
        style={{
          padding: 18,
          background: 'var(--c-surface)',
          border: '1px solid var(--c-border)',
          borderRadius: 'var(--r-4)',
        }}
      >
        <ContactForm
          paroisses={paroisses.map((p) => ({ slug: p.slug, nom: p.nom }))}
          defaultParoisseSlug={paroisses[0]?.slug ?? null}
          userEmail={user?.email ?? null}
        />
      </div>
    </div>
  )
}
