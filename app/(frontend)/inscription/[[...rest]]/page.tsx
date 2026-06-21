import type { Metadata } from 'next'
import { SignUp } from '@clerk/nextjs'

import { AuthShell, clerkAppearance } from '@/components/auth/auth-shell'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Créer un compte',
  robots: { index: false },
}

function safeNext(n: string | undefined): string {
  if (!n || !n.startsWith('/') || n.startsWith('//')) return '/'
  return n
}

export default async function InscriptionPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const params = await searchParams
  return (
    <AuthShell subtitle="Créez votre compte pour rejoindre votre paroisse.">
      <SignUp
        path="/inscription"
        signInUrl="/connexion"
        fallbackRedirectUrl={safeNext(params.next)}
        appearance={clerkAppearance}
      />
    </AuthShell>
  )
}
