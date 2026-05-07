// Démo dev-only (AC-12 story 1.9) : vérifie que serializeForClient n'émet
// aucune erreur Next.js de sérialisation en traversant la boundary RSC → Client.

import { notFound } from 'next/navigation'
import { getPayload, serializeForClient } from '@/lib/payload'
import type { Paroisse } from '@/lib/payload'
import type { Serialized } from '@/lib/payload/serialize'
import ParoisseDemoList from './_components/ParoisseDemoList'

export const dynamic = 'force-dynamic'

export default async function DataFetchDemoPage() {
  if (process.env.NODE_ENV !== 'development') notFound()

  const payload = await getPayload()
  const { docs } = await payload.find({
    collection: 'paroisses',
    limit: 10,
    depth: 1,
  })

  const paroisses = serializeForClient(docs as Paroisse[])

  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="mb-4 text-2xl font-bold">🔬 Démo data-fetch (dev only)</h1>
      <p className="mb-6 text-sm text-gray-500">
        Vérifie que <code>serializeForClient</code> élimine les Date objects avant passage en props
        RSC → Client.
      </p>
      <ParoisseDemoList paroisses={paroisses as Serialized<Paroisse>[]} />
    </main>
  )
}
