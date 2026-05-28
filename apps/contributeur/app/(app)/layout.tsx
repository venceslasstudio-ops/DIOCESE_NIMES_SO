import type { ReactNode } from 'react'
import { AppFrame } from '@/components/shell/app-frame'
import { CTopBar } from '@/components/shell/c-top-bar'
import { CNavbar } from '@/components/shell/c-navbar'

export const dynamic = 'force-dynamic'

/**
 * Shell layout for authenticated contributor pages.
 * - Renders sticky CTopBar + bottom CNavbar
 * - Pages put content in <main className="contrib-scroll">
 *
 * Mocked: role=pretre + badge counts. Real role wiring lands with auth.
 */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <AppFrame>
      <CTopBar badge={4} />
      {children}
      <CNavbar role="pretre" badge={{ contenu: 3, moderation: 2 }} />
    </AppFrame>
  )
}
