'use client'

/**
 * Stub badge counter — sera cable a la subscription Web Push en story 5.3.
 * Pour 1.10 on rend simplement rien (count = 0).
 */
export function NotificationBadge({ count = 0 }: { count?: number }) {
  if (count <= 0) return null
  const label = count > 99 ? '99+' : String(count)
  return (
    <span
      aria-live="polite"
      aria-atomic="true"
      aria-label={`${String(count)} notification${count > 1 ? 's' : ''} non lue${count > 1 ? 's' : ''}`}
      className="absolute -top-1 -right-1 inline-flex min-w-[18px] items-center justify-center rounded-full bg-[var(--color-primary)] px-1 text-[10px] font-medium text-[var(--color-background)]"
    >
      {label}
    </span>
  )
}
