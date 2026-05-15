'use client'

import { I } from '@/components/design-system/primitives'
import { Logo } from '@/components/design-system/primitives'

interface StepValeurProps {
  onNext: () => void
}

const FEATURES = [
  {
    ic: 'candle' as const,
    title: 'Prier',
    desc: 'Lectures du jour, homélies, intentions.',
  },
  {
    ic: 'people' as const,
    title: 'Participer',
    desc: 'Calendrier, groupes, missions.',
  },
  {
    ic: 'mega' as const,
    title: 'Être informé',
    desc: 'Annonces, vie paroissiale, notifications.',
  },
] as const

export function OnboardingStepValeur({ onNext }: StepValeurProps) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100%',
        padding: '20px 0 0',
      }}
    >
      {/* Logo circle */}
      <div style={{ display: 'flex', justifyContent: 'center', margin: '24px 0 28px' }}>
        <div
          style={{
            width: 200,
            height: 200,
            borderRadius: '50%',
            background:
              'radial-gradient(circle at 30% 30%, rgba(122,158,126,0.22), transparent 60%), var(--c-neutral-100)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Logo size={140} />
        </div>
      </div>

      {/* Heading */}
      <h2
        id="onboarding-step-1-heading"
        style={{
          fontFamily: 'var(--ff-display)',
          fontSize: 26,
          fontWeight: 600,
          lineHeight: 1.1,
          letterSpacing: '-0.02em',
          color: 'var(--c-text)',
          margin: 0,
        }}
      >
        Tout ton ensemble paroissial dans une seule app.
      </h2>
      <p style={{ color: 'var(--c-text-muted)', fontSize: 14, marginTop: 12, lineHeight: 1.5 }}>
        Cinq paroisses, un même chemin. Voici ce que tu peux faire :
      </p>

      {/* Features */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 18 }}>
        {FEATURES.map((f) => {
          const Ic = I[f.ic]
          return (
            <div key={f.title} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 'var(--r-3)',
                  background: 'var(--c-neutral-100)',
                  color: 'var(--c-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
                aria-hidden="true"
              >
                <Ic size={20} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--c-text)' }}>
                  {f.title}
                </div>
                <div style={{ color: 'var(--c-text-muted)', fontSize: 13, lineHeight: 1.4 }}>
                  {f.desc}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div style={{ flex: 1 }} />

      {/* CTA */}
      <button
        type="button"
        onClick={onNext}
        style={{
          marginTop: 24,
          width: '100%',
          height: 48,
          borderRadius: 'var(--r-3)',
          background: 'var(--c-secondary)',
          color: '#fff',
          border: 'none',
          fontSize: 15,
          fontWeight: 600,
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
        }}
        aria-label="Continuer vers l'étape suivante"
      >
        Continuer
        <I.arrowRight size={18} />
      </button>
    </div>
  )
}
