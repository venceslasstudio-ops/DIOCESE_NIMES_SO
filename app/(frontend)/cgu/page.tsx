import type { Metadata } from 'next'

import { getLegalGlobal } from '@/lib/payload/getLegalGlobal'
import { LegalPageLayout } from '@/components/legal/legal-page-layout'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: "Conditions générales d'utilisation",
  robots: { index: true, follow: true },
}

export const revalidate = 3600

export default async function CGUPage() {
  const doc = (await getLegalGlobal('cgu').catch(() => null)) as Record<string, unknown> | null

  return (
    <LegalPageLayout
      title="Conditions générales d'utilisation"
      content={doc?.contenu ?? null}
      version={doc?.version as string | undefined}
      entreeEnVigueur={doc?.entreeEnVigueur as string | undefined}
      historiquePath="/cgu/historique"
    />
  )
}
