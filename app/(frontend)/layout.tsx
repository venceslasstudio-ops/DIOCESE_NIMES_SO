import type { ReactNode } from 'react'

export default function FrontendLayout({ children }: { children: ReactNode }) {
  return <main className="min-h-screen">{children}</main>
}
