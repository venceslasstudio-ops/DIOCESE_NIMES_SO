import type { Metadata } from 'next'
import { SignIn } from '@clerk/nextjs'

import { AuthShell, clerkAppearance } from '@/components/auth/auth-shell'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Connexion',
  robots: { index: false },
}

function safeNext(n: string | undefined): string {
  if (!n || !n.startsWith('/') || n.startsWith('//')) return '/'
  return n
}

export default async function ConnexionPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const params = await searchParams
  return (
    <AuthShell subtitle="Connectez-vous pour participer à la vie de votre paroisse.">
      <SignIn
        path="/connexion"
        signUpUrl="/inscription"
        fallbackRedirectUrl={safeNext(params.next)}
        appearance={clerkAppearance}
      />
    </AuthShell>
  )
}
