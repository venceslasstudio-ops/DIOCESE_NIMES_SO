'use client'

import React, { forwardRef, type CSSProperties, type KeyboardEvent } from 'react'

void React

const HEX_RE = /^#[0-9A-Fa-f]{6}$/

export interface ParishPillProps {
  slug: string
  label: string
  color?: string | null
  isActive: boolean
  onSelect: (slug: string) => void
  onKeyNav: (e: KeyboardEvent<HTMLButtonElement>) => void
}

export const ParishPill = forwardRef<HTMLButtonElement, ParishPillProps>(function ParishPill(
  { slug, label, color, isActive, onSelect, onKeyNav },
  ref,
) {
  const safeColor = color && HEX_RE.test(color) ? color : null
  const dotColor = safeColor ?? 'var(--c-primary)'
  // Active pill incarne la couleur de la paroisse : Bethléem doré, NDE bleu
  // marial, Caissargues prune, St-Pierre rouge, St-Césaire vert olivier. Pour
  // la pill "Toutes" (slug spécial sans couleur), fallback sur le primary teal
  // de la marque pour rester lumineux (et non pas le --c-secondary presque-noir).
  const activeBg = safeColor ?? 'var(--c-primary)'

  const buttonStyle: CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    padding: '8px 14px',
    borderRadius: 'var(--r-pill, 9999px)',
    fontSize: 13,
    fontWeight: 500,
    lineHeight: 1,
    whiteSpace: 'nowrap',
    flexShrink: 0,
    cursor: 'pointer',
    border: '1.5px solid',
    transition:
      'background-color 150ms ease-out, color 150ms ease-out, border-color 150ms ease-out',
    backgroundColor: isActive ? activeBg : 'transparent',
    color: isActive ? 'var(--c-neutral-50)' : 'var(--c-text-muted)',
    borderColor: isActive ? activeBg : 'var(--c-border)',
  }

  return (
    <button
      ref={ref}
      type="button"
      role="tab"
      aria-selected={isActive}
      aria-label={`Paroisse ${label}`}
      tabIndex={isActive ? 0 : -1}
      data-slug={slug}
      onClick={() => {
        onSelect(slug)
      }}
      onKeyDown={onKeyNav}
      style={buttonStyle}
      className="focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--c-secondary,#4a634d)] motion-reduce:transition-none"
    >
      {!isActive ? (
        <span
          aria-hidden="true"
          style={{
            display: 'inline-block',
            width: 8,
            height: 8,
            borderRadius: '50%',
            backgroundColor: dotColor,
            flexShrink: 0,
          }}
        />
      ) : null}
      <span>{label}</span>
    </button>
  )
})
