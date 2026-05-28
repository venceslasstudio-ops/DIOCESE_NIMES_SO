import type { ReactNode } from 'react'

type AppFrameProps = {
  children: ReactNode
  dark?: boolean
}

/**
 * Top-level layout for authed contributor pages.
 * - Sage liseré at top (in globals.css via body::before)
 * - Mobile-first: full width on phones; max-width 480 centered on larger screens
 * - Reserves bottom space for nav (84px) — pages render inside scrollable main
 */
export function AppFrame({ children, dark = false }: AppFrameProps) {
  return (
    <div
      style={{
        minHeight: '100vh',
        background: dark ? 'var(--c-bg-warm)' : 'var(--c-bg)',
        color: dark ? '#F4EFE7' : 'var(--c-text)',
        display: 'flex',
        flexDirection: 'column',
        maxWidth: 480,
        margin: '0 auto',
        position: 'relative',
      }}
    >
      {children}
    </div>
  )
}
