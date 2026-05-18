import type { Metadata } from 'next'

import { getLegalGlobal } from '@/lib/payload/getLegalGlobal'
import { LegalPageLayout } from '@/components/legal/legal-page-layout'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Politique de confidentialité',
  robots: { index: true, follow: true },
}

export const revalidate = 3600

export default async function PolitiqueConfidentialitePage() {
  const doc = (await getLegalGlobal('confidentialite').catch(() => null)) as Record<
    string,
    unknown
  > | null

  return (
    <LegalPageLayout
      title="Politique de confidentialité"
      content={doc?.contenu ?? null}
      version={doc?.version as string | undefined}
      entreeEnVigueur={doc?.entreeEnVigueur as string | undefined}
      historiquePath="/politique-de-confidentialite/historique"
    />
  )
}
