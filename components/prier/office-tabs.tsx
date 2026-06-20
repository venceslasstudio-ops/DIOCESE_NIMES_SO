'use client'

import { motion } from 'motion/react'
import Link from 'next/link'

import { springGentle, useAppReducedMotion } from '../../lib/motion'

const TABS = [
  { key: null, label: 'Messe' },
  { key: 'laudes', label: 'Laudes' },
  { key: 'vepres', label: 'Vêpres' },
  { key: 'complies', label: 'Complies' },
] as const

/**
 * Sélecteur d'office de la section Prier (Messe | Laudes | Vêpres | Complies).
 * Liens SSR-friendly, pilule active qui glisse entre onglets (layoutId Motion).
 */
export function OfficeTabs({
  dateStr,
  office,
  isToday,
}: {
  dateStr: string
  office: string | null
  isToday: boolean
}) {
  const reduced = useAppReducedMotion()

  const hrefFor = (key: string | null): string => {
    const params = new URLSearchParams()
    if (!isToday) params.set('date', dateStr)
    if (key) params.set('office', key)
    const qs = params.toString()
    return `/prier${qs ? `?${qs}` : ''}`
  }

  return (
    <nav aria-label="Choisir un office" className="mx-4 mt-3">
      <div className="flex gap-1 rounded-full border border-[var(--c-border)] bg-[var(--c-surface)] p-1">
        {TABS.map((tab) => {
          const active = office === tab.key
          return (
            <Link
              key={tab.label}
              href={hrefFor(tab.key)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex min-h-[44px] flex-1 items-center justify-center rounded-full px-2 py-2 text-center text-[13px] font-medium ${
                active ? 'text-[var(--c-neutral-50,#f4f6f2)]' : 'text-[var(--c-text-secondary)]'
              }`}
            >
              {active ? (
                <motion.span
                  layoutId="office-tab-pill"
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-[var(--c-secondary)]"
                  transition={reduced ? { duration: 0 } : springGentle}
                  style={{ zIndex: 0 }}
                />
              ) : null}
              <span className="relative z-10">{tab.label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
