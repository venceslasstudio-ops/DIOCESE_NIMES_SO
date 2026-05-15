'use client'

// AppBar pour /annonces/[slug] — canvas: titre vide + bouton retour gauche + bouton share droite

import { useRouter } from 'next/navigation'
import { ShareButton } from './share-button'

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

interface Props {
  url: string
  title: string
  text: string
}

export function AnnonceDetailAppBar({ url, title, text }: Props) {
  const router = useRouter()

  const handleBack = () => {
    router.back()
  }

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '8px 12px 12px',
        minHeight: 52,
      }}
      role="banner"
    >
      {/* Bouton retour */}
      <button
        type="button"
        onClick={handleBack}
        aria-label="Retour aux annonces"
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

      {/* Titre vide — espace flex */}
      <div style={{ flex: 1 }} />

      {/* Bouton share — icône uniquement (canvas style) */}
      <ShareButton url={url} title={title} text={text} iconOnly />
    </div>
  )
}
