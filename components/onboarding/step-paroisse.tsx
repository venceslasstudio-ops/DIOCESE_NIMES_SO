'use client'

import { IconPeople, IconCross, IconCheck, ArrRight } from '@/components/design-system/primitives'
import type { ParishRadioItem } from './parish-radio-list'
import { paroisseColor } from '../../lib/paroisses/colors'

interface StepParoisseProps {
  items: ParishRadioItem[]
  selectedId: number | null
  onSelect: (id: number) => void
  onNext: () => void
  onPrev: () => void
}

// id=-1 is the sentinel for "Toutes"
const ALL_ID = -1

export function OnboardingStepParoisse({ items, selectedId, onSelect, onNext }: StepParoisseProps) {
  const canContinue = selectedId !== null

  // Build the grid: real paroisses + "Toutes" card at end
  const cards = [
    ...items,
    {
      id: ALL_ID,
      slug: 'toutes',
      nom: 'Toutes',
      couleur: 'var(--c-secondary)',
      adresse: 'Ne pas filtrer',
    },
  ]

  return (
    <div
      style={{ display: 'flex', flexDirection: 'column', minHeight: '100%', padding: '20px 0 0' }}
    >
      {/* Heading */}
      <h2
        id="onboarding-step-2-heading"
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
        Quelle paroisse fréquentez-vous&nbsp;?
      </h2>
      <p style={{ color: 'var(--c-text-muted)', fontSize: 14, marginTop: 8, lineHeight: 1.5 }}>
        Vous pourrez la changer à tout moment.
      </p>

      {/* 2×3 grid */}
      <div
        role="radiogroup"
        aria-label="Sélectionner votre paroisse principale"
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 10,
          marginTop: 20,
        }}
      >
        {cards.map((p) => {
          const sel = selectedId === p.id
          const color = paroisseColor(p.slug) ?? 'var(--c-secondary)'
          const isAll = p.id === ALL_ID

          return (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={sel}
              onClick={() => {
                onSelect(p.id)
              }}
              style={{
                padding: 14,
                borderRadius: 'var(--r-3)',
                background: sel ? 'var(--c-neutral-100)' : 'var(--c-surface)',
                border: sel ? `1.5px solid ${color}` : '1px solid var(--c-border)',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                minHeight: 110,
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'border-color .15s, background .15s',
                outline: 'none',
              }}
            >
              {/* Top row: color circle + optional check */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                }}
              >
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: '50%',
                    background: color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                  aria-hidden="true"
                >
                  {isAll ? (
                    <IconPeople size={18} color="#fff" />
                  ) : (
                    <IconCross size={16} color="#fff" />
                  )}
                </div>
                {sel ? <IconCheck size={18} color={color} /> : null}
              </div>

              {/* Parish name + description */}
              <div>
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    fontFamily: 'var(--ff-display)',
                    lineHeight: 1.2,
                    color: 'var(--c-text)',
                  }}
                >
                  {p.nom}
                </div>
                {p.adresse ? (
                  <div style={{ fontSize: 11, color: 'var(--c-text-muted)', marginTop: 2 }}>
                    {p.adresse}
                  </div>
                ) : null}
              </div>
            </button>
          )
        })}
      </div>

      <div style={{ flex: 1 }} />

      {/* CTA */}
      <button
        type="button"
        disabled={!canContinue}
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
          cursor: canContinue ? 'pointer' : 'not-allowed',
          opacity: canContinue ? 1 : 0.4,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          transition: 'opacity .15s',
        }}
        aria-label="Continuer vers l'étape suivante"
      >
        Continuer
        <ArrRight size={18} />
      </button>
    </div>
  )
}
