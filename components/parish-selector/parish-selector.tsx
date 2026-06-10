'use client'

import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  type CSSProperties,
  type KeyboardEvent,
} from 'react'
import { usePathname } from 'next/navigation'

void React

import { ALL_PAROISSES, useParish } from '../../lib/parish-context'
import { ParishPill } from './parish-pill'

/**
 * Couleurs territoriales canoniques par paroisse — source de vérité pour les
 * pills, les halos hero, les dots, les borders. Mirroir des tokens CSS
 * `--p-*` définis dans globals.css. La DB stocke encore une valeur sage
 * legacy `#7a9e7e` sur chaque paroisse depuis un ancien seed ; ce mapping
 * override silencieusement pour ne pas exiger une migration DB.
 */
const PAROISSE_HEX: Record<string, string> = {
  bethleem: '#c58a3d',
  'notre-dame-des-enfants': '#4a6e94',
  caissargues: '#8e4a6e',
  'saint-pierre': '#b14b4b',
  'saint-cesaire': '#5e8b6f',
}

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

  // Override the DB-stored `p.couleur` (currently seeded with a legacy sage
  // value on every paroisse) with the canonical per-slug palette — the
  // 5 paroisses each have their own territorial hue in tokens (see
  // globals.css :root --p-*). This is the source of truth for the
  // identity-by-paroisse principle of direction-2.
  const items = useMemo<PillItem[]>(
    () => [
      { slug: ALL_PAROISSES, label: 'Toutes', color: null },
      ...paroisses.map((p) => {
        const maybeNomCourt = (p as { nomCourt?: unknown }).nomCourt
        const label =
          typeof maybeNomCourt === 'string' && maybeNomCourt.length > 0 ? maybeNomCourt : p.nom
        return { slug: p.slug, label, color: PAROISSE_HEX[p.slug] ?? p.couleur ?? null }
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

  // Auto-scroll vers la pill active au mount et quand la paroisse change.
  // Sans ça, sélectionner Caissargues / Saint-Pierre / Saint-Césaire laisse
  // la pill hors viewport (au-delà des 3 premières) et l'utilisateur ne sait
  // pas quelle paroisse est sélectionnée.
  useEffect(() => {
    const idx = items.findIndex((it) => it.slug === selectedParish)
    if (idx < 0) return
    const target = buttonsRef.current[idx]
    if (target && typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ behavior: 'instant', block: 'nearest', inline: 'center' })
    }
  }, [selectedParish, items])

  // Hide on auth / error / admin routes — these screens have their own
  // self-contained chrome — and on peripheral routes where there is no
  // parish context to choose (P1 3e vague impeccable).
  const HIDDEN_PREFIXES = [
    '/connexion',
    '/onboarding',
    '/offline',
    '/maintenance',
    '/admin',
    '/_design-system',
    '/newsletter',
    '/recherche',
    '/cgu',
    '/mentions-legales',
    '/politique-de-confidentialite',
    '/parametres',
    '/messagerie',
    '/notifications',
    '/dev',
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
