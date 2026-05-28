import type { ReactNode } from 'react'
import { AppFrame } from '@/components/shell/app-frame'

export const dynamic = 'force-dynamic'

/**
 * Auth layout — no top bar, no nav. Just the frame.
 * The sage liseré at the top comes from body::before in globals.css.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return <AppFrame>{children}</AppFrame>
}
