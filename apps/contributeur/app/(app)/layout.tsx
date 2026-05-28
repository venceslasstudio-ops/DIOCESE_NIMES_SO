import type { ReactNode } from 'react'
import { AppFrame } from '@/components/shell/app-frame'
import { CNavbar } from '@/components/shell/c-navbar'
import { UserProvider } from '@/components/shell/user-context'
import { getCurrentUser } from '@/lib/auth/get-current-user'

export const dynamic = 'force-dynamic'

/**
 * Shell layout for authenticated contributor pages.
 * - Fetches the current Supabase user + Payload `utilisateurs` row
 * - Provides the user via UserContext so CTopBar shows the right name/avatar
 * - Drives CNavbar role from the DB role (super-admin → super, etc.)
 *
 * The middleware (`middleware.ts`) already redirects unauthenticated users to
 * `/login`, so `user` is normally non-null here. We still guard defensively.
 */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser()
  return (
    <UserProvider
      user={
        user
          ? {
              id: user.id,
              name: user.name,
              email: user.email,
              role: user.rawRole ?? 'utilisateur',
              photoUrl: user.photoUrl,
            }
          : null
      }
    >
      <AppFrame>
        {children}
        <CNavbar role={user?.role ?? 'contributeur'} badge={{ contenu: 3, moderation: 2 }} />
      </AppFrame>
    </UserProvider>
  )
}
