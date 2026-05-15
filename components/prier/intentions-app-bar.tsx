'use client'

// AppBar pour /prier/intentions — canvas: titre "Intentions" + bouton retour gauche

import { useRouter } from 'next/navigation'

const ChevLeftIcon = () => (
  <svg
    aria-hidden="true"
    width={22}
    height={22}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.6}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="m15 6-6 6 6 6" />
  </svg>
)

export function IntentionsAppBar() {
  const router = useRouter()

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '8px 12px 12px',
        minHeight: 48,
      }}
      role="banner"
    >
      <button
        type="button"
        onClick={() => {
          router.back()
        }}
        aria-label="Retour"
        style={{
          width: 36,
          height: 36,
          borderRadius: 18,
          border: 'none',
          background: 'transparent',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          color: 'var(--c-text)',
        }}
      >
        <ChevLeftIcon />
      </button>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 16, fontWeight: 600, lineHeight: 1.2, color: 'var(--c-text)' }}>
          Intentions
        </div>
      </div>
    </div>
  )
}
