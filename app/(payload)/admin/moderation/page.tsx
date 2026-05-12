import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { redirect } from 'next/navigation'
import { canModerate } from '@/lib/payload/access'
import { ModerationShell } from '@/components/admin/moderation/moderation-shell'
import { getPayload } from 'payload'
import configPromise from '@payload-config'

export const metadata = {
  title: 'Dashboard de modération',
}

export default async function ModerationDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>
}) {
  const user = await getCurrentUser()
  if (!user || !canModerate(user)) {
    redirect('/admin')
  }

  const params = await searchParams
  const activeTab = params.tab ?? 'signalements'

  const payload = await getPayload({ config: configPromise })

  // Fetch counts for badge counters
  const [pendingTickets, _flaggedCommentsCount, _pendingVerifications, pendingAccountsCount] =
    await Promise.all([
      payload.count({
        collection: 'moderation-tickets',
        where: { statut: { equals: 'en_attente' } },
      }),
      // flagged comments count — we do a lightweight query via Supabase in the shell
      Promise.resolve({ totalDocs: 0 }), // placeholder, shell will fetch client-side
      payload.count({
        collection: 'verification-requests',
        where: {
          status: { in: ['en_attente', 'en_traitement'] },
        },
      }),
      payload.count({
        collection: 'utilisateurs',
        where: {
          and: [
            { verifie: { equals: false } },
            { archived: { equals: false } },
            {
              role: {
                in: ['utilisateur', 'utilisateur-verifie'],
              },
            },
          ],
        },
      }),
    ])

  const counts = {
    signalements: pendingTickets.totalDocs,
    commentaires: 0, // fetched client-side
    comptes: pendingAccountsCount.totalDocs,
    contenus: 0,
    audit: 0,
  }

  return <ModerationShell activeTab={activeTab} initialCounts={counts} userRole={user.role} />
}
