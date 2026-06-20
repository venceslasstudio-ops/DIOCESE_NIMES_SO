import { redirect } from 'next/navigation'

import { requireContributorAccess } from '@/lib/contributeur/require-access'

export const dynamic = 'force-dynamic'

/** /c/compte est rehomé dans /c/profil (refonte contributeur 2026-06). */
export default async function ComptePage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>
}) {
  const params = await searchParams
  await requireContributorAccess(params.role, { nextPath: '/c/compte' })
  redirect('/c/profil')
}
