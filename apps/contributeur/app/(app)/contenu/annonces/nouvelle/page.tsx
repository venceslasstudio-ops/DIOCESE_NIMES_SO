import { redirect } from 'next/navigation'

import { getCurrentUser } from '@/lib/auth/get-current-user'
import { getAllParoisses } from '@/lib/data/get-paroisses'

import { AnnonceCreateForm } from './annonce-form'

export const dynamic = 'force-dynamic'

export default async function AnnonceCreatePage() {
  const [user, paroisses] = await Promise.all([getCurrentUser(), getAllParoisses()])

  if (!user || !user.payloadId) {
    redirect('/login')
  }

  const canPublishDirect = user.role === 'super' || user.role === 'pretre'

  // Pour un contributeur, on filtre les paroisses sur celles qu'il peut administrer.
  const visibleParoisses = canPublishDirect
    ? paroisses
    : paroisses.filter((p) => user.paroisseIds.includes(p.id))

  const defaultParoisseId = visibleParoisses[0]?.id ?? null

  return (
    <AnnonceCreateForm
      paroisses={visibleParoisses}
      canPublishDirect={canPublishDirect}
      defaultParoisseId={defaultParoisseId}
    />
  )
}
