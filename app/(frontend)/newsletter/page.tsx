import type { Metadata } from 'next'

import { NewsletterForm } from './newsletter-form'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Newsletter — Paroisse Nîmes Sud-Ouest',
  description:
    'Restez informé des actualités des 5 paroisses de Nîmes Sud-Ouest. Inscrivez-vous gratuitement à notre newsletter hebdomadaire.',
  openGraph: {
    title: 'Newsletter — Paroisse Nîmes Sud-Ouest',
    description:
      'Actualités, événements et vie paroissiale livrés chaque semaine dans votre boîte mail.',
    type: 'website',
  },
}

export default function NewsletterPage() {
  return (
    <main id="main-content">
      {/* AppBar — no back on public page */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '8px 12px 12px',
          minHeight: 48,
        }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 16, fontWeight: 600, lineHeight: 1.2 }}>Newsletter</div>
        </div>
      </div>

      <div style={{ padding: '0 20px 90px' }}>
        {/* Header centered */}
        <div style={{ textAlign: 'center', padding: '14px 0' }}>
          <div
            style={{
              width: 80,
              height: 80,
              borderRadius: '50%',
              background: 'var(--c-neutral-100)',
              color: 'var(--c-secondary)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 12,
            }}
          >
            {/* mail icon */}
            <svg
              width={36}
              height={36}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.6}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="m3 7 9 6 9-6" />
            </svg>
          </div>

          <h1
            style={{
              fontFamily: 'var(--ff-display)',
              fontSize: 24,
              fontWeight: 600,
              lineHeight: 1.1,
              letterSpacing: '-0.02em',
              color: 'var(--c-text)',
              margin: 0,
            }}
          >
            Le digest hebdomadaire
          </h1>

          <p
            style={{
              fontSize: 13.5,
              color: 'var(--c-text-muted)',
              marginTop: 8,
              lineHeight: 1.55,
            }}
          >
            Chaque mercredi soir : l&apos;essentiel de la semaine, les homélies, les événements à
            venir et les intentions de la communauté.
          </p>
        </div>

        {/* Form card */}
        <div className="card" style={{ padding: 16, marginTop: 8 }}>
          <NewsletterForm source="page newsletter" />
        </div>

        {/* Footnote */}
        <p
          style={{
            fontSize: 11,
            color: 'var(--c-text-faint)',
            marginTop: 14,
            textAlign: 'center',
            lineHeight: 1.5,
          }}
        >
          Double opt-in · désabonnement en 1 clic · zéro spam · RGPD respecté.
        </p>
      </div>
    </main>
  )
}
