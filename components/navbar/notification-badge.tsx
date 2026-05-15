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
      style={{
        position: 'absolute',
        top: -4,
        right: -6,
        minWidth: 16,
        height: 16,
        padding: '0 4px',
        background: 'var(--c-urgent, #b83b3b)',
        color: '#fff',
        fontSize: 10,
        fontWeight: 600,
        lineHeight: '16px',
        borderRadius: 999,
        textAlign: 'center',
        pointerEvents: 'none',
      }}
    >
      {label}
    </span>
  )
}
