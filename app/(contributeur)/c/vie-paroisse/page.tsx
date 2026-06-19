import { redirect } from 'next/navigation'

import { requireContributorAccess } from '@/lib/contributeur/require-access'

export const dynamic = 'force-dynamic'

/** Alias liste — remplacé par la bibliothèque unifiée (refonte contributeur 2026-06).
 *  Sans cette route, /c/vie-paroisse tombait en 404 (B7, audit 2026-06-19). */
export default async function VieParoisseRedirect({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>
}) {
  const params = await searchParams
  await requireContributorAccess(params.role, { nextPath: '/c/vie-paroisse' })
  redirect('/c/contenu?type=vie-paroisse')
}
