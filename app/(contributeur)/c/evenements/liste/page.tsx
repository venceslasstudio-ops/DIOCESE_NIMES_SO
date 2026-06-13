import { redirect } from 'next/navigation'

import { requireContributorAccess } from '@/lib/contributeur/require-access'

export const dynamic = 'force-dynamic'

/** Remplacé par la bibliothèque unifiée (refonte contributeur 2026-06). */
export default async function EvenementsListeRedirect({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>
}) {
  const params = await searchParams
  await requireContributorAccess(params.role, { nextPath: '/c/evenements/liste' })
  redirect('/c/contenu?type=evenement')
}
