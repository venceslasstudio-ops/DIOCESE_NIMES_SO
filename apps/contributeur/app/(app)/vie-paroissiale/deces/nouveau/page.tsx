import { redirect } from 'next/navigation'

import { getCurrentUser } from '@/lib/auth/get-current-user'
import { getAllParoisses } from '@/lib/data/get-paroisses'

import { DecesCreateForm } from './deces-form'

export const dynamic = 'force-dynamic'

export default async function DecesCreatePage() {
  const [user, paroisses] = await Promise.all([getCurrentUser(), getAllParoisses()])
  if (!user || !user.payloadId) redirect('/login')

  const isAdmin = user.role === 'super' || user.role === 'pretre'
  const visibleParoisses = isAdmin
    ? paroisses
    : paroisses.filter((p) => user.paroisseIds.includes(p.id))

  return (
    <DecesCreateForm
      paroisses={visibleParoisses}
      defaultParoisseId={visibleParoisses[0]?.id ?? null}
    />
  )
}
