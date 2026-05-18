import { NextResponse } from 'next/server'

import { getPayload } from '@/lib/payload/getPayloadHMR'
import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const auth = req.headers.get('authorization')
  const cronSecret = getEnv().CRON_SECRET ?? ''
  const expected = `Bearer ${cronSecret}`
  if (auth !== expected) {
    return new NextResponse('Unauthorized', { status: 401 })
  }

  const startMs = Date.now()
  const payload = await getPayload()
  const now = new Date().toISOString()

  const { docs } = await payload.find({
    collection: 'petites-annonces',
    where: {
      and: [{ statut: { equals: 'publiee' } }, { dateExpiration: { less_than: now } }],
    },
    limit: 100,
    depth: 0,
    overrideAccess: true,
  })

  await Promise.allSettled(
    docs.map((doc: { id: string | number }) =>
      payload.update({
        collection: 'petites-annonces',
        id: doc.id,
        data: { statut: 'expiree' },
        overrideAccess: true,
      }),
    ),
  )

  const durationMs = Date.now() - startMs
  logger.info({ expired: docs.length, durationMs }, 'Cron expire-petites-annonces')

  return NextResponse.json({ expired: docs.length })
}
