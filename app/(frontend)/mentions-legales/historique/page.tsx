import type { Metadata } from 'next'

import { getLegalGlobal } from '@/lib/payload/getLegalGlobal'
import { LegalHistoriqueLayout } from '@/components/legal/legal-historique-layout'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Historique — Mentions légales',
  robots: { index: true, follow: true },
}

export const revalidate = 3600

export default async function MentionsLegalesHistoriquePage() {
  const doc = (await getLegalGlobal('mentions-legales').catch(() => null)) as Record<
    string,
    unknown
  > | null

  const historique = (doc?.historique as unknown[] | undefined) ?? []

  return (
    <LegalHistoriqueLayout
      title="Mentions légales"
      backPath="/mentions-legales"
      entries={historique}
    />
  )
}
