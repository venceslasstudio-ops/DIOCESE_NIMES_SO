'use client'

// AppBar pour la page /annonces — canvas: titre "Annonces" + subtitle + bouton filtre
// Pas de bouton retour sur la page liste (back=false).

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSearchParams } from 'next/navigation'

const FilterIcon = () => (
  <svg
    aria-hidden="true"
    width={20}
    height={20}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.6}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M3 5h18l-7 9v6l-4-2v-4z" />
  </svg>
)

export function AnnoncesAppBar() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [open, setOpen] = useState(false)

  const handleFilter = () => {
    setOpen((prev) => !prev)
    // Le filtre est géré via CategoryFilter — ce bouton toggle la visibilité du panneau
    // ou pourrait ouvrir un bottom-sheet; ici on scroll vers les chips
    const el = document.getElementById('annonces-filter-chips')
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }

  void router
  void searchParams
  void open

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
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            fontFamily: 'var(--ff-display)',
            fontSize: 'clamp(26px, 7vw, 32px)',
            fontWeight: 500,
            lineHeight: 1.0,
            letterSpacing: '-0.025em',
            color: 'var(--c-text)',
          }}
        >
          Annonces
        </div>
        <div
          style={{
            fontSize: 13,
            color: 'var(--c-text-muted)',
            marginTop: 6,
            lineHeight: 1.5,
          }}
        >
          Tous les contenus de l&apos;ensemble paroissial
        </div>
      </div>
      <button
        type="button"
        onClick={handleFilter}
        aria-label="Filtrer les annonces"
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
          color: 'var(--c-text-secondary)',
        }}
      >
        <FilterIcon />
      </button>
    </div>
  )
}
