import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'

export const metadata: Metadata = {
  title: 'Messagerie — Paroisses Nîmes Sud-Ouest',
}

export default async function MessagerieLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser()

  const authorizedRoles = [
    'utilisateur-verifie',
    'contributeur',
    'moderateur',
    'pretre',
    'super-admin',
  ]

  const userRole = typeof user?.role === 'string' ? user.role : ''
  if (!user || !authorizedRoles.includes(userRole)) {
    redirect('/connexion?redirect=/messagerie')
  }

  return <>{children}</>
}
