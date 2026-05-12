import React from 'react'
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

import { StateBadge, type BadgeVariant } from './state-badge'

interface SettingsSectionCardProps {
  href: string
  icon: LucideIcon
  title: string
  subtitle: string
  badge?: { label: string; variant: BadgeVariant }
  disabled?: boolean
  ariaLabel: string
}

export function SettingsSectionCard({
  href,
  icon: Icon,
  title,
  subtitle,
  badge,
  disabled,
  ariaLabel,
}: SettingsSectionCardProps) {
  return (
    <Link
      href={href}
      prefetch
      aria-label={ariaLabel}
      aria-disabled={disabled ? 'true' : undefined}
      className={`group flex items-center gap-4 rounded-xl border border-[var(--color-border)]/20 bg-[var(--color-surface)]/5 p-4 transition-opacity motion-reduce:transition-none md:transition-all md:hover:translate-x-0.5 md:hover:shadow-md ${
        disabled ? 'pointer-events-none opacity-50' : 'opacity-100 active:opacity-[0.85]'
      }`}
      tabIndex={disabled ? -1 : undefined}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
        <Icon size={20} aria-hidden="true" />
      </span>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-[var(--color-text-primary)]">{title}</p>
        <p className="truncate text-xs text-[var(--color-text-primary)]/60">{subtitle}</p>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {badge ? <StateBadge label={badge.label} variant={badge.variant} /> : null}
        <ChevronRight
          size={18}
          className="text-[var(--color-text-primary)]/40 transition-transform motion-reduce:transition-none md:group-hover:translate-x-0.5"
          aria-hidden="true"
        />
      </div>
    </Link>
  )
}
