'use client'

import { useState } from 'react'

import { trackEvent } from '../../lib/analytics/plausible'

interface ShareButtonProps {
  title: string
  text?: string
}

/** Bouton de partage RÉEL (B1, audit 2026-06-19) : le bouton était mort
 *  (page server, aucun onClick). Web Share API si dispo, sinon copie du lien
 *  dans le presse-papier avec confirmation. Cible tactile 44px. */
export function ShareButton({ title, text }: ShareButtonProps) {
  const [copied, setCopied] = useState(false)

  async function handleShare() {
    const url = typeof window !== 'undefined' ? window.location.href : ''
    trackEvent('obseques-share-click')
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({ title, text, url })
        return
      }
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => {
        setCopied(false)
      }, 2200)
    } catch {
      /* l'utilisateur a annulé le partage natif — silencieux */
    }
  }

  return (
    <div style={{ position: 'relative' }}>
      <button
        type="button"
        aria-label="Partager cette page"
        onClick={() => {
          void handleShare()
        }}
        style={{
          width: 44,
          height: 44,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'transparent',
          border: 'none',
          cursor: 'pointer',
          color: 'var(--c-text)',
          borderRadius: 12,
        }}
      >
        <svg
          width={20}
          height={20}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
          <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
        </svg>
      </button>
      <span aria-live="polite" className="sr-only">
        {copied ? 'Lien copié dans le presse-papier' : ''}
      </span>
      {copied ? (
        <span
          role="status"
          style={{
            position: 'absolute',
            top: '100%',
            right: 0,
            marginTop: 6,
            whiteSpace: 'nowrap',
            background: 'var(--c-primary)',
            color: '#fff',
            fontSize: 13,
            fontWeight: 600,
            padding: '6px 10px',
            borderRadius: 10,
            boxShadow: '0 6px 16px rgba(0,0,0,0.18)',
            zIndex: 10,
          }}
        >
          Lien copié
        </span>
      ) : null}
    </div>
  )
}
