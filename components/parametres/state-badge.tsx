import React from 'react'

export type BadgeVariant = 'success' | 'warning' | 'neutral'

interface StateBadgeProps {
  label: string
  variant?: BadgeVariant
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  success: 'bg-[#1a3c2b]/80 text-[#e1e5df]',
  warning: 'bg-[#4a2c10]/80 text-[#e1e5df]',
  neutral: 'bg-[var(--color-text-primary)]/10 text-[var(--color-text-primary)]/70',
}

export function StateBadge({ label, variant = 'neutral' }: StateBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] leading-none font-medium ${VARIANT_CLASSES[variant]}`}
      aria-hidden="true"
    >
      {label}
    </span>
  )
}
