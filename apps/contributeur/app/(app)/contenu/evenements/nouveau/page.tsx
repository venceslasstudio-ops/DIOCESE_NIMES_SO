import { redirect } from 'next/navigation'

import { getCurrentUser } from '@/lib/auth/get-current-user'
import { getAllParoisses } from '@/lib/data/get-paroisses'

import { EvenementCreateForm } from './evenement-form'

export const dynamic = 'force-dynamic'

export default async function EventCreatePage() {
  const [user, paroisses] = await Promise.all([getCurrentUser(), getAllParoisses()])

  if (!user || !user.payloadId) {
    redirect('/login')
  }

  const canPublishDirect = user.role === 'super' || user.role === 'pretre'
  const visibleParoisses = canPublishDirect
    ? paroisses
    : paroisses.filter((p) => user.paroisseIds.includes(p.id))

  return <EvenementCreateForm paroisses={visibleParoisses} canPublishDirect={canPublishDirect} />
}
