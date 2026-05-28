import type { ReactNode } from 'react'
import { AppFrame } from '@/components/shell/app-frame'
import { CNavbar } from '@/components/shell/c-navbar'

export const dynamic = 'force-dynamic'

/**
 * Shell layout for authenticated contributor pages.
 * - Renders AppFrame (mobile-first centered) + bottom CNavbar
 * - Each page renders its own <CTopBar> (default or back={true} for detail screens)
 * - Pages put content in <main className="contrib-scroll">
 *
 * Mocked: role=pretre + badge counts. Real role wiring lands with auth.
 */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <AppFrame>
      {children}
      <CNavbar role="pretre" badge={{ contenu: 3, moderation: 2 }} />
    </AppFrame>
  )
}
