import { redirect } from 'next/navigation'

import { requireContributorAccess } from '@/lib/contributeur/require-access'

export const dynamic = 'force-dynamic'

// Refonte contributeur 2026-06 : la création passe par le composer unifié.
export default async function EvenementCreateRedirect({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>
}) {
  const params = await searchParams
  await requireContributorAccess(params.role, { nextPath: '/c/evenements/nouveau' })
  redirect('/c/publier?type=evenement')
}
