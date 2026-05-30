import { type Metadata } from 'next'
import IntentionsFeed from '@/components/prier/intentions-feed'
import { IntentionForm } from '@/components/prier/intention-form'
import { Suspense } from 'react'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Intentions de prière — Nîmes Sud-Ouest',
  description:
    'Déposez votre intention de prière et priez avec la communauté des paroisses de Nîmes Sud-Ouest.',
}

export const revalidate = 60

export default function IntentionsPage() {
  return (
    <main
      className="mx-auto max-w-[60ch] px-4 py-8"
      style={{ paddingBottom: 'calc(96px + env(safe-area-inset-bottom))' }}
    >
      <header style={{ marginBottom: 28 }}>
        <p
          className="text-label"
          style={{ color: 'var(--c-sage)', letterSpacing: '0.14em', marginBottom: 6 }}
        >
          Prier
        </p>
        <h1
          className="font-display"
          style={{
            fontSize: 'clamp(28px, 7vw, 40px)',
            fontWeight: 500,
            lineHeight: 1.0,
            letterSpacing: '-0.025em',
            color: 'var(--c-text)',
            textWrap: 'balance',
            margin: 0,
            fontVariationSettings: '"opsz" 144',
          }}
        >
          Intentions de prière
        </h1>
        <blockquote
          style={{
            margin: '20px 0 0',
            padding: '0 0 0 20px',
            position: 'relative',
            fontFamily: 'var(--ff-display)',
            fontStyle: 'italic',
            fontSize: 'clamp(17px, 4.4vw, 21px)',
            lineHeight: 1.45,
            color: 'var(--c-text-secondary)',
            textWrap: 'pretty',
          }}
        >
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: -4,
              left: 0,
              fontFamily: 'var(--ff-display)',
              fontSize: 32,
              lineHeight: 1,
              color: 'var(--c-sage)',
              opacity: 0.55,
            }}
          >
            “
          </span>
          Demandez, on vous donnera ; cherchez, vous trouverez ; frappez, on vous ouvrira.
          <cite
            style={{
              display: 'block',
              marginTop: 10,
              fontSize: 12,
              fontStyle: 'normal',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: 'var(--c-text-muted)',
              fontFamily: 'var(--ff-ui)',
            }}
          >
            Matthieu 7, 7
          </cite>
        </blockquote>
        <p
          style={{
            marginTop: 18,
            fontSize: 14,
            color: 'var(--c-text-muted)',
            lineHeight: 1.55,
            maxWidth: '52ch',
          }}
        >
          Confiez vos joies, vos peines et vos espérances à la prière de notre communauté.
        </p>
      </header>

      <IntentionForm />

      <section style={{ marginTop: 36 }}>
        <h2
          className="font-display"
          style={{
            fontSize: 22,
            fontWeight: 500,
            lineHeight: 1.2,
            letterSpacing: '-0.015em',
            color: 'var(--c-text)',
            margin: '0 0 16px',
          }}
        >
          Intentions de la communauté
        </h2>
        <Suspense
          fallback={
            <div
              style={{
                color: 'var(--c-text-muted)',
                padding: '32px 0',
                textAlign: 'center',
                fontSize: 14,
              }}
            >
              Chargement des intentions…
            </div>
          }
        >
          <IntentionsFeed />
        </Suspense>
      </section>
    </main>
  )
}
