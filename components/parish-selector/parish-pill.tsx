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
  const dotColor = safeColor ?? 'var(--c-secondary, #4a634d)'

  const buttonStyle: CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    padding: '7px 12px',
    borderRadius: 'var(--r-pill, 9999px)',
    fontSize: 13,
    fontWeight: 500,
    lineHeight: 1,
    whiteSpace: 'nowrap',
    flexShrink: 0,
    cursor: 'pointer',
    border: '1px solid',
    transition:
      'background-color 150ms ease-out, color 150ms ease-out, border-color 150ms ease-out',
    backgroundColor: isActive ? 'var(--c-secondary, #4a634d)' : 'var(--c-surface, #ffffff)',
    color: isActive ? 'var(--c-neutral-50, #f4f6f2)' : 'var(--c-text-secondary, #2c3b31)',
    borderColor: isActive
      ? 'var(--c-secondary, #4a634d)'
      : 'var(--c-border, rgba(122,158,126,0.22))',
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
      <span>{label}</span>
    </button>
  )
})
