import { redirect } from 'next/navigation'

import { requireContributorAccess } from '@/lib/contributeur/require-access'

export const dynamic = 'force-dynamic'

/** /c/notifications est renommé /c/alertes (refonte contributeur 2026-06, B0). */
export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>
}) {
  const params = await searchParams
  await requireContributorAccess(params.role, { nextPath: '/c/notifications' })
  redirect('/c/alertes')
}
