'use client'

import { IconCheck } from '@/components/design-system/primitives'

interface StepLegalProps {
  cguVersion: string
  confidentialiteVersion: string
  cguChecked: boolean
  confChecked: boolean
  onSetCgu: (v: boolean) => void
  onSetConf: (v: boolean) => void
  onComplete: () => void
  onPrev: () => void
  loading?: boolean
}

export function OnboardingStepLegal({
  cguVersion,
  confidentialiteVersion,
  cguChecked,
  confChecked,
  onSetCgu,
  onSetConf,
  onComplete,
  loading = false,
}: StepLegalProps) {
  const canFinish = cguChecked && confChecked

  const checkboxes = [
    {
      id: 'cgu-check',
      label: "J'accepte les Conditions générales d'utilisation",
      href: '/cgu',
      version: cguVersion,
      checked: cguChecked,
      onChange: onSetCgu,
    },
    {
      id: 'conf-check',
      label: "J'accepte la politique de confidentialité",
      href: '/politique-de-confidentialite',
      version: confidentialiteVersion,
      checked: confChecked,
      onChange: onSetConf,
    },
  ]

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100%',
        padding: '24px 0 0',
      }}
    >
      {/* Heading */}
      <h2
        id="onboarding-step-4-heading"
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
        Avant de commencer.
      </h2>
      <p style={{ color: 'var(--c-text-muted)', fontSize: 14, marginTop: 10, lineHeight: 1.5 }}>
        Pour participer, tu dois accepter nos conditions. Nous respectons strictement le RGPD : zéro
        tracking individuel, suppression de compte en un clic.
      </p>

      {/* Checkboxes */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 24 }}>
        {checkboxes.map((c) => (
          <label
            key={c.id}
            htmlFor={c.id}
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 12,
              padding: 14,
              borderRadius: 'var(--r-3)',
              background: 'var(--c-surface)',
              border: '1px solid var(--c-border)',
              cursor: 'pointer',
            }}
          >
            {/* Visually hidden native checkbox for a11y */}
            <input
              id={c.id}
              type="checkbox"
              checked={c.checked}
              onChange={(e) => {
                c.onChange(e.target.checked)
              }}
              aria-required="true"
              style={{
                position: 'absolute',
                opacity: 0,
                width: 1,
                height: 1,
                overflow: 'hidden',
                whiteSpace: 'nowrap',
                clip: 'rect(0,0,0,0)',
              }}
            />
            {/* Custom visual checkbox */}
            <span
              aria-hidden="true"
              style={{
                width: 22,
                height: 22,
                borderRadius: 6,
                border: c.checked ? 'none' : '1.5px solid var(--c-border-strong)',
                background: c.checked ? 'var(--c-secondary)' : 'transparent',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                marginTop: 1,
                transition: 'background .15s, border .15s',
              }}
            >
              {c.checked ? <IconCheck size={14} color="#fff" /> : null}
            </span>

            {/* Label text */}
            <span style={{ flex: 1, fontSize: 13.5, lineHeight: 1.45, color: 'var(--c-text)' }}>
              {c.label} (v{c.version}){' · '}
              <a
                href={c.href}
                target="_blank"
                rel="noopener noreferrer ugc"
                style={{
                  color: 'var(--c-secondary)',
                  textDecoration: 'underline',
                  textUnderlineOffset: 3,
                }}
                onClick={(e) => {
                  e.stopPropagation()
                }}
              >
                Lire
              </a>
            </span>
          </label>
        ))}
      </div>

      {/* Footnote */}
      <p
        style={{
          fontSize: 12,
          color: 'var(--c-text-faint)',
          marginTop: 20,
          lineHeight: 1.5,
          fontFamily: 'var(--ff-mono)',
        }}
      >
        nimes-catholique.fr
      </p>

      <div style={{ flex: 1 }} />

      {/* Terminer button */}
      <button
        type="button"
        disabled={!canFinish || loading}
        onClick={onComplete}
        style={{
          marginTop: 24,
          marginBottom: 32,
          width: '100%',
          height: 48,
          borderRadius: 'var(--r-3)',
          background: 'var(--c-secondary)',
          color: '#fff',
          border: 'none',
          fontSize: 15,
          fontWeight: 600,
          cursor: canFinish && !loading ? 'pointer' : 'not-allowed',
          opacity: canFinish && !loading ? 1 : 0.55,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          transition: 'opacity .15s',
        }}
        aria-label="Terminer l'inscription"
      >
        {loading ? 'Enregistrement…' : 'Terminer'}
        {!loading ? <IconCheck size={18} /> : null}
      </button>
    </div>
  )
}
