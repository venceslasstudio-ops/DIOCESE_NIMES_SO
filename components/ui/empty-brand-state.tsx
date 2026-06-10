import Link from 'next/link'
import type { ReactNode } from 'react'

/**
 * Empty state de marque — spec DESIGN.md : croix décorative ochre en filigrane,
 * titre Fraunces italique, support body-sm muted, un seul CTA ghost optionnel.
 * Remplace les empty states orphelins à emoji (3e vague impeccable).
 */
export function EmptyBrandState({
  title,
  description,
  ctaLabel,
  ctaHref,
  icon,
}: {
  title: string
  description?: string
  ctaLabel?: string
  ctaHref?: string
  /** Remplace la croix décorative par défaut */
  icon?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div
        aria-hidden="true"
        className="font-display text-[34px] leading-none text-[var(--c-or,#c99a4d)] opacity-40"
      >
        {icon ?? '✠'}
      </div>
      <h2 className="font-display mt-4 mb-0 text-[22px] leading-snug font-medium [text-wrap:balance] text-[var(--c-text)] italic">
        {title}
      </h2>
      {description ? (
        <p className="mx-auto mt-2 mb-0 max-w-[38ch] text-[13.5px] leading-relaxed text-[var(--c-text-muted)]">
          {description}
        </p>
      ) : null}
      {ctaLabel && ctaHref ? (
        <Link
          href={ctaHref}
          className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full border border-[var(--c-border-strong)] px-5 text-[13.5px] font-semibold text-[var(--c-secondary)] no-underline"
        >
          {ctaLabel}
        </Link>
      ) : null}
    </div>
  )
}
