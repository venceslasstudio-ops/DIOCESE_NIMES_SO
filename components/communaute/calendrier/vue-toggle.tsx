'use client'

import type { CSSProperties } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useCallback } from 'react'

export function VueToggle() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const currentVue = searchParams.get('vue') === 'mois' ? 'mois' : 'agenda'

  const setVue = useCallback(
    (vue: 'agenda' | 'mois') => {
      const params = new URLSearchParams(searchParams.toString())
      params.set('vue', vue)
      router.replace(`${pathname}?${params.toString()}`, { scroll: false })
    },
    [pathname, router, searchParams],
  )

  const activeStyle: CSSProperties = {
    flex: 1,
    padding: '8px 0',
    borderRadius: 'var(--r-pill)',
    border: 'none',
    background: 'var(--c-surface)',
    fontWeight: 600,
    fontSize: 13,
    boxShadow: 'var(--sh-1)',
    cursor: 'pointer',
    color: 'var(--c-text)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  }

  const inactiveStyle: CSSProperties = {
    flex: 1,
    padding: '8px 0',
    borderRadius: 'var(--r-pill)',
    border: 'none',
    background: 'transparent',
    color: 'var(--c-text-muted)',
    fontSize: 13,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  }

  return (
    <div
      role="group"
      aria-label="Vues du calendrier"
      style={{
        flex: 1,
        maxWidth: 360,
        padding: 4,
        borderRadius: 'var(--r-pill)',
        background: 'var(--c-neutral-100)',
        display: 'flex',
      }}
    >
      <button
        type="button"
        role="radio"
        aria-checked={currentVue === 'agenda'}
        onClick={() => {
          setVue('agenda')
        }}
        style={currentVue === 'agenda' ? activeStyle : inactiveStyle}
      >
        {/* list icon */}
        <svg
          width={14}
          height={14}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ verticalAlign: -2, flexShrink: 0 }}
        >
          <path d="M8 6h13M8 12h13M8 18h13" />
          <circle cx="4" cy="6" r="1" fill="currentColor" />
          <circle cx="4" cy="12" r="1" fill="currentColor" />
          <circle cx="4" cy="18" r="1" fill="currentColor" />
        </svg>
        Agenda
      </button>

      <button
        type="button"
        role="radio"
        aria-checked={currentVue === 'mois'}
        onClick={() => {
          setVue('mois')
        }}
        style={currentVue === 'mois' ? activeStyle : inactiveStyle}
      >
        {/* grid icon */}
        <svg
          width={14}
          height={14}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ verticalAlign: -2, flexShrink: 0 }}
        >
          <rect x="3" y="3" width="8" height="8" rx="1" />
          <rect x="13" y="3" width="8" height="8" rx="1" />
          <rect x="3" y="13" width="8" height="8" rx="1" />
          <rect x="13" y="13" width="8" height="8" rx="1" />
        </svg>
        Mois
      </button>
    </div>
  )
}
