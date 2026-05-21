'use client'

import React, {
  memo,
  useCallback,
  useMemo,
  useRef,
  type CSSProperties,
  type KeyboardEvent,
} from 'react'
import { usePathname } from 'next/navigation'

void React

import { ALL_PAROISSES, useParish } from '../../lib/parish-context'
import { ParishPill } from './parish-pill'

interface PillItem {
  slug: string
  label: string
  color: string | null
}

interface ParishSelectorProps {
  mode?: 'default' | 'hero'
}

function ParishSelectorImpl({ mode = 'default' }: ParishSelectorProps) {
  const pathname = usePathname()
  const { selectedParish, setSelectedParish, paroisses } = useParish()
  const buttonsRef = useRef<(HTMLButtonElement | null)[]>([])

  const items = useMemo<PillItem[]>(
    () => [
      { slug: ALL_PAROISSES, label: 'Toutes', color: null },
      ...paroisses.map((p) => {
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

  // Hide on auth / error / admin routes — these screens have their own
  // self-contained chrome (per mockup: connexion, onboarding, offline, 404).
  const HIDDEN_PREFIXES = [
    '/connexion',
    '/onboarding',
    '/offline',
    '/maintenance',
    '/admin',
    '/_design-system',
  ] as const
  if (pathname && HIDDEN_PREFIXES.some((p) => pathname.startsWith(p))) return null

  const isHero = mode === 'hero'

  const wrapperStyle: CSSProperties = isHero
    ? {
        position: 'relative',
        width: '100%',
      }
    : {
        position: 'sticky',
        top: 0,
        zIndex: 30,
        width: '100%',
        background: 'var(--c-bg, #f8faf5)',
        borderBottom: '0.5px solid var(--c-divider, rgba(28,50,45,0.08))',
      }

  const listStyle: CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    padding: isHero ? '4px 0' : '10px 16px',
    overflowX: 'auto',
    scrollbarWidth: 'none',
  }

  return (
    <div style={wrapperStyle} data-testid="parish-selector" className="parish-selector-root">
      <div
        role="tablist"
        aria-label="Sélecteur de paroisse"
        style={listStyle}
        className="parish-selector-list [&::-webkit-scrollbar]:hidden"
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
