import { redirect } from 'next/navigation'

import { requireContributorAccess } from '@/lib/contributeur/require-access'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Intentions de prière' }

/**
 * La modération des intentions de prière vit dans l'inbox unifiée
 * (`/c/moderation?type=intentions`). Cette route ne sert plus que de
 * redirection (pas de 404 pour les anciens liens).
 */
export default async function IntentionsPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>
}) {
  const params = await searchParams
  await requireContributorAccess(params.role, { nextPath: '/c/intentions' })
  const query = new URLSearchParams({ type: 'intentions' })
  if (params.role) query.set('role', params.role)
  redirect(`/c/moderation?${query.toString()}`)
}
