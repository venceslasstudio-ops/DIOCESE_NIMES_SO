import type { Metadata } from 'next'

import { getLegalGlobal } from '@/lib/payload/getLegalGlobal'
import { LegalPageLayout } from '@/components/legal/legal-page-layout'
import { PhotoCredits } from '@/components/legal/photo-credits'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Mentions légales',
  robots: { index: true, follow: true },
}

export const revalidate = 3600

export default async function MentionsLegalesPage() {
  const doc = (await getLegalGlobal('mentions-legales').catch(() => null)) as Record<
    string,
    unknown
  > | null

  return (
    <>
      <LegalPageLayout
        title="Mentions légales"
        content={doc?.contenu ?? null}
        version={doc?.version as string | undefined}
        entreeEnVigueur={doc?.entreeEnVigueur as string | undefined}
        historiquePath="/mentions-legales/historique"
      />
      <PhotoCredits />
    </>
  )
}
