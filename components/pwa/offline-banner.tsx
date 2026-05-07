'use client'

import { useOnlineStatus } from '../../lib/pwa/useOnlineStatus'

export function OfflineBanner() {
  const { online } = useOnlineStatus()

  if (online) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 top-0 z-50 flex items-center justify-center gap-2 px-4 pb-2 text-sm font-medium"
      style={{
        background: 'var(--color-primary, #7A9E7E)',
        color: 'var(--color-background, #181C19)',
        paddingTop: 'calc(env(safe-area-inset-top) + 0.5rem)',
      }}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <line x1="2" y1="2" x2="22" y2="22" />
        <path d="M8.5 16.5a5 5 0 0 1 7 0" />
        <path d="M2 8.82a15 15 0 0 1 4.17-2.65" />
        <path d="M10.66 5c4.01-.36 8.14.9 11.34 3.76" />
      </svg>
      Hors ligne — contenus mis en cache disponibles
    </div>
  )
}
