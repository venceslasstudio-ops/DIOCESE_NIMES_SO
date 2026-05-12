'use client'

import Link from 'next/link'
import { useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { trackEvent } from '../../lib/analytics/plausible'

interface HomeEntryCardProps {
  title: string
  description: string
  cta: string
  href: string
  accentColor: string
  icon: 'prayer' | 'community' | 'procedures'
  ariaLabel: string
}

function EntryIcon({ type }: { type: HomeEntryCardProps['icon'] }) {
  switch (type) {
    case 'prayer':
      return (
        <svg
          width="32"
          height="32"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <path d="M12 21a9 9 0 0 0 9-9c0-4.97-4.03-9-9-9s-9 4.03-9 9 4.03 9 9 9z" />
          <path d="M12 7v6m-3-3h6" />
        </svg>
      )
    case 'community':
      return (
        <svg
          width="32"
          height="32"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 7a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      )
    case 'procedures':
      return (
        <svg
          width="32"
          height="32"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6M16 13H8M16 17H8M10 9H8" />
        </svg>
      )
  }
}

export function HomeEntryCard({
  title,
  description,
  cta,
  href,
  accentColor,
  icon,
  ariaLabel,
}: HomeEntryCardProps) {
  const router = useRouter()

  const handleMouseEnter = useCallback(() => {
    router.prefetch(href)
  }, [router, href])

  const handleClick = useCallback(() => {
    trackEvent('Home Card Clicked', { card: icon })
  }, [icon])

  return (
    <Link
      href={href}
      aria-label={ariaLabel}
      onMouseEnter={handleMouseEnter}
      onFocus={handleMouseEnter}
      onClick={handleClick}
      className="group bg-card/60 flex flex-col overflow-hidden rounded-xl border border-white/5 backdrop-blur-sm transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0"
      style={{ '--accent-color': accentColor } as React.CSSProperties}
    >
      <div className="relative flex items-center justify-center p-6" style={{ color: accentColor }}>
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{ backgroundColor: accentColor }}
          aria-hidden="true"
        />
        <div className="relative">
          <EntryIcon type={icon} />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">{title}</h3>
        <p className="text-sm text-[var(--color-text-primary)]/70">{description}</p>
        <span className="mt-auto pt-2 text-sm font-medium" style={{ color: accentColor }}>
          {cta}
        </span>
      </div>
    </Link>
  )
}
