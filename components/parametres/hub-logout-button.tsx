'use client'

import { useRouter } from 'next/navigation'

export function HubLogoutButton() {
  const router = useRouter()

  async function handleLogout() {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })
    } catch {
      // Non bloquant
    }
    router.replace('/')
    router.refresh()
  }

  return (
    <button
      type="button"
      onClick={() => void handleLogout()}
      aria-label="Se déconnecter"
      className="btn btn-secondary btn-block"
      style={{
        marginTop: 14,
        padding: '10px',
        fontSize: 13,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
      }}
    >
      {/* logout icon */}
      <svg
        width={14}
        height={14}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M14 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2v-2M10 12h11m0 0-3-3m3 3-3 3" />
      </svg>
      Se déconnecter
    </button>
  )
}
