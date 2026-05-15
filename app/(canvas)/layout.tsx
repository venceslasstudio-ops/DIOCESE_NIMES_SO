import type { Metadata } from 'next'
import type { ReactNode } from 'react'

// Standalone route-group layout for the design canvas preview.
// Skips the (frontend) chrome (navbar, parish selector, search, footer)
// so the 41 mobile artboards render against the design's neutral canvas
// background without competing UI.

export const metadata = {
  robots: { index: false, follow: false },
} satisfies Metadata

export default function CanvasLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body style={{ margin: 0, background: '#f0eee9' }}>{children}</body>
    </html>
  )
}
