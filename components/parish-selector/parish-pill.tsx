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
  const accent = safeColor ?? 'var(--color-primary, #7a9e7e)'

  const baseStyle: CSSProperties = isActive
    ? {
        backgroundColor: accent,
        color: '#ffffff',
        borderColor: accent,
        transform: 'scale(1.05)',
      }
    : {
        backgroundColor: 'transparent',
        borderColor: accent,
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
      style={baseStyle}
      className={[
        'inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-1.5 whitespace-nowrap',
        'text-foreground text-sm font-medium',
        'transition-all duration-150 ease-out',
        'focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2',
        'focus-visible:outline-[color:var(--color-primary,#7a9e7e)]',
        'motion-reduce:transition-none',
      ].join(' ')}
    >
      {safeColor ? (
        <span
          aria-hidden="true"
          className="inline-block size-2 rounded-full"
          style={{ backgroundColor: safeColor }}
        />
      ) : null}
      <span>{label}</span>
    </button>
  )
})
