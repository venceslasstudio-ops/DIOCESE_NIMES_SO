import type { Metadata } from 'next'

import { getLegalGlobal } from '@/lib/payload/getLegalGlobal'
import { LegalHistoriqueLayout } from '@/components/legal/legal-historique-layout'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Historique — Politique de confidentialité',
  robots: { index: true, follow: true },
}

export const revalidate = 3600

export default async function PolitiqueConfidentialiteHistoriquePage() {
  const doc = (await getLegalGlobal('confidentialite').catch(() => null)) as Record<
    string,
    unknown
  > | null

  const historique = (doc?.historique as unknown[] | undefined) ?? []

  return (
    <LegalHistoriqueLayout
      title="Politique de confidentialité"
      backPath="/politique-de-confidentialite"
      entries={historique}
    />
  )
}
