import { redirect } from 'next/navigation'

import { requireContributorAccess } from '@/lib/contributeur/require-access'

export const dynamic = 'force-dynamic'

/** Remplacé par la bibliothèque unifiée (refonte contributeur 2026-06). */
export default async function AnnoncesRedirect({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>
}) {
  const params = await searchParams
  await requireContributorAccess(params.role, { nextPath: '/c/annonces' })
  redirect('/c/contenu?type=annonce')
}
