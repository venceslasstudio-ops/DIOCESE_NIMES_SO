'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useTransition } from 'react'

const CATEGORIES = [
  { value: '', label: 'Toutes' },
  { value: 'urgente', label: 'Urgentes', urgent: true },
  { value: 'animation-liturgique', label: 'Liturgie' },
  { value: 'animation-enfants', label: 'Caté' },
  { value: 'accueil', label: 'Accueil' },
  { value: 'eucharistie-malades', label: 'Eucharistie' },
  { value: 'nettoyage', label: 'Nettoyage' },
  { value: 'jardinage', label: 'Jardinage' },
  { value: 'aide-administrative', label: 'Administratif' },
  { value: 'transport', label: 'Transport' },
  { value: 'kermesse', label: 'Kermesse' },
  { value: 'informatique', label: 'Informatique' },
  { value: 'autre', label: 'Autre' },
]

export function CategoryChips() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [, startTransition] = useTransition()

  const currentStatut = searchParams.get('statut') ?? ''
  const currentCategorie = searchParams.get('categorie') ?? ''

  const activeValue = currentStatut === 'urgente' ? 'urgente' : currentCategorie

  function handleSelect(value: string, isUrgent: boolean) {
    const params = new URLSearchParams(searchParams.toString())
    if (value === '') {
      params.delete('statut')
      params.delete('categorie')
    } else if (isUrgent) {
      params.set('statut', 'urgente')
      params.delete('categorie')
    } else {
      params.delete('statut')
      params.set('categorie', value)
    }
    startTransition(() => {
      router.replace(`/communaute/benevolat?${params.toString()}`)
    })
  }

  return (
    <div
      style={{
        display: 'flex',
        gap: 6,
        padding: '10px 16px 0',
        overflowX: 'auto',
        scrollbarWidth: 'none',
      }}
      className="scroll-fade-x [&::-webkit-scrollbar]:hidden"
    >
      {CATEGORIES.map((cat) => {
        const isActive = activeValue === cat.value
        const isUrgent = cat.urgent === true

        let chipStyle: React.CSSProperties
        if (isActive && !isUrgent) {
          chipStyle = {
            background: 'var(--c-secondary)',
            color: 'var(--c-neutral-50)',
            borderColor: 'var(--c-secondary)',
          }
        } else if (isUrgent) {
          chipStyle = {
            background: isActive ? 'var(--c-urgent)' : 'var(--c-rouge-soft)',
            color: isActive ? '#fff' : 'var(--c-urgent)',
            borderColor: 'transparent',
          }
        } else {
          chipStyle = {}
        }

        return (
          <button
            key={cat.value}
            onClick={() => {
              handleSelect(cat.value, isUrgent)
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 10px',
              borderRadius: 9999,
              fontSize: 12,
              fontWeight: 500,
              lineHeight: 1,
              background: 'var(--c-neutral-100)',
              color: 'var(--c-text-secondary)',
              border: '1px solid var(--c-border)',
              whiteSpace: 'nowrap',
              flexShrink: 0,
              cursor: 'pointer',
              fontFamily: 'inherit',
              ...chipStyle,
            }}
            aria-pressed={isActive}
          >
            {cat.label}
          </button>
        )
      })}
    </div>
  )
}
