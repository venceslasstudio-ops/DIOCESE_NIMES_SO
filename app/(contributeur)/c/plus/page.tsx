import { redirect } from 'next/navigation'

import { requireContributorAccess } from '@/lib/contributeur/require-access'

export const dynamic = 'force-dynamic'

/** L'ancien hub /c/plus est supprimé ; son contenu utile vit dans /c/profil. */
export default async function PlusPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>
}) {
  const params = await searchParams
  await requireContributorAccess(params.role, { nextPath: '/c/plus' })
  redirect('/c/profil')
}
