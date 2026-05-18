import type { Metadata } from 'next'

import { getLegalGlobal } from '@/lib/payload/getLegalGlobal'
import { LegalHistoriqueLayout } from '@/components/legal/legal-historique-layout'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Historique — CGU',
  robots: { index: true, follow: true },
}

export const revalidate = 3600

export default async function CGUHistoriquePage() {
  const doc = (await getLegalGlobal('cgu').catch(() => null)) as Record<string, unknown> | null

  const historique = (doc?.historique as unknown[] | undefined) ?? []

  return (
    <LegalHistoriqueLayout
      title="Conditions générales d'utilisation"
      backPath="/cgu"
      entries={historique}
    />
  )
}
