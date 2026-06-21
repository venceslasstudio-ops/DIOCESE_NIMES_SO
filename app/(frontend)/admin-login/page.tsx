import type { Metadata } from 'next'
import { SignIn } from '@clerk/nextjs'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Connexion administration',
  robots: { index: false, follow: false },
}

export default function AdminLoginPage() {
  return (
    <div
      style={{
        minHeight: '100svh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
      }}
    >
      <SignIn routing="hash" fallbackRedirectUrl="/admin" />
    </div>
  )
}
