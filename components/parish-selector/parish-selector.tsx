'use client'

import React, { memo, useCallback, useMemo, useRef, type KeyboardEvent } from 'react'

void React

import { ALL_PAROISSES, useParish } from '../../lib/parish-context'
import { ParishPill } from './parish-pill'

interface PillItem {
  slug: string
  label: string
  color: string | null
}

function ParishSelectorImpl() {
  const { selectedParish, setSelectedParish, paroisses } = useParish()
  const buttonsRef = useRef<(HTMLButtonElement | null)[]>([])

  const items = useMemo<PillItem[]>(
    () => [
      { slug: ALL_PAROISSES, label: 'Toutes', color: null },
      ...paroisses.map((p) => {
        // Le schéma Paroisses ne contient pas (encore) `nomCourt` ; AC-3 prévoit
        // le fallback sur `nom`. Type guard pour rester compatible si le champ
        // est ajouté plus tard.
        const maybeNomCourt = (p as { nomCourt?: unknown }).nomCourt
        const label =
          typeof maybeNomCourt === 'string' && maybeNomCourt.length > 0 ? maybeNomCourt : p.nom
        return { slug: p.slug, label, color: p.couleur ?? null }
      }),
    ],
    [paroisses],
  )

  const focusIndex = useCallback((idx: number) => {
    const target = buttonsRef.current[idx]
    if (target) target.focus()
  }, [])

  const handleKeyNav = useCallback(
    (e: KeyboardEvent<HTMLButtonElement>) => {
      const len = items.length
      if (len === 0) return
      const currentIdx = items.findIndex((it) => it.slug === selectedParish)
      const goTo = (idx: number) => {
        const target = items[idx]
        if (!target) return
        setSelectedParish(target.slug)
        focusIndex(idx)
      }
      switch (e.key) {
        case 'ArrowRight':
          e.preventDefault()
          goTo((currentIdx + 1 + len) % len)
          break
        case 'ArrowLeft':
          e.preventDefault()
          goTo((currentIdx - 1 + len) % len)
          break
        case 'Home':
          e.preventDefault()
          goTo(0)
          break
        case 'End':
          e.preventDefault()
          goTo(len - 1)
          break
        case 'Enter':
        case ' ': {
          e.preventDefault()
          const slug = e.currentTarget.dataset.slug
          if (slug) setSelectedParish(slug)
          break
        }
        default:
          break
      }
    },
    [focusIndex, items, selectedParish, setSelectedParish],
  )

  return (
    <div
      className={[
        'bg-background/85 sticky top-0 z-30 w-full backdrop-blur',
        'border-border/40 border-b',
        'before:pointer-events-none before:absolute before:inset-y-0 before:left-0 before:z-10 before:w-6',
        'before:from-background before:bg-gradient-to-r before:to-transparent md:before:hidden',
        'after:pointer-events-none after:absolute after:inset-y-0 after:right-0 after:z-10 after:w-6',
        'after:from-background after:bg-gradient-to-l after:to-transparent md:after:hidden',
      ].join(' ')}
      data-testid="parish-selector"
    >
      <div
        role="tablist"
        aria-label="Sélecteur de paroisse"
        className={[
          'flex items-center gap-2 overflow-x-auto px-4 py-2 md:justify-center md:overflow-visible',
          '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
        ].join(' ')}
      >
        {items.map((item, idx) => (
          <ParishPill
            key={item.slug}
            ref={(node) => {
              buttonsRef.current[idx] = node
            }}
            slug={item.slug}
            label={item.label}
            color={item.color}
            isActive={item.slug === selectedParish}
            onSelect={setSelectedParish}
            onKeyNav={handleKeyNav}
          />
        ))}
      </div>
    </div>
  )
}

export const ParishSelector = memo(ParishSelectorImpl)
