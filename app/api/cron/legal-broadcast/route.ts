import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import { createElement } from 'react'
import { render } from '@react-email/render'

import config from '@payload-config'
import { getResendClient } from '@/lib/email/resend'
import { logger } from '@/lib/logger'
import LegalUpdateEmail from '@/emails/legal-update'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const BATCH_SIZE = 50

interface LegalFlag {
  pendingBroadcast?: boolean
  affectedDocs?: { doc?: string }[]
}

interface LegalDoc {
  version?: string
  notesDeVersion?: string
}

interface UtilisateurDoc {
  email?: string
  nom?: string
}

/**
 * POST /api/cron/legal-broadcast
 * Déclenché par le cron trigger Cloudflare.
 * Lit LegalRevocationFlag.pendingBroadcast.
 * Si true → pagine tous les utilisateurs et envoie un email de notification.
 * Quand terminé → marque broadcastCompleted: true.
 */
export async function POST(request: Request) {
  // Auth interne
  const authHeader = request.headers.get('Authorization')
  const expectedToken = process.env.CRON_INTERNAL_TOKEN
  if (expectedToken && authHeader !== `Bearer ${expectedToken}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const payload = await getPayload({ config })

  // Lit le flag
  let flag: LegalFlag | null = null
  try {
    const flagRes: unknown = await payload.findGlobal({
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Payload v3 slug type does not include dynamic legal globals
      slug: 'legal-revocation-flag' as any,
      overrideAccess: true,
    })
    flag = flagRes as LegalFlag | null
  } catch (err) {
    logger.error(
      { op: 'legal.broadcast.flag-read-failed', err: String(err) },
      'legal.broadcast.flag-read-failed',
    )
    return NextResponse.json({ ok: false, reason: 'flag-read-failed' }, { status: 500 })
  }

  if (!flag?.pendingBroadcast) {
    return NextResponse.json({ ok: true, reason: 'no-pending-broadcast' })
  }

  // Récupère les versions courantes et notes
  const fetchLegal = async (slug: string): Promise<LegalDoc | null> => {
    try {
      const res: unknown = await payload.findGlobal({
        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Payload v3 slug type does not include dynamic legal globals
        slug: slug as any,
        overrideAccess: true,
      })
      return res as LegalDoc
    } catch {
      return null
    }
  }
  const cguDoc = await fetchLegal('cgu')
  const confDoc = await fetchLegal('confidentialite')

  const cguVersion = cguDoc?.version ?? '1.0.0'
  const confVersion = confDoc?.version ?? '1.0.0'
  const cguNotes = cguDoc?.notesDeVersion ?? ''
  const confNotes = confDoc?.notesDeVersion ?? ''

  const affectedDocs = (flag.affectedDocs ?? [])
    .map((d) => d.doc)
    .filter((d): d is string => typeof d === 'string')

  const docsToNotify: ('cgu' | 'conf')[] =
    affectedDocs.length > 0
      ? affectedDocs.filter((d): d is 'cgu' | 'conf' => d === 'cgu' || d === 'conf')
      : ['cgu', 'conf']

  let page = 1
  let totalSent = 0
  let totalFailed = 0

  const fromEmail = process.env.RESEND_FROM_EMAIL ?? 'no-reply@nimes-sud.catholique.fr'
  const resend = getResendClient()

  for (;;) {
    const { docs } = await payload.find({
      collection: 'utilisateurs',
      where: { archived: { equals: false } },
      limit: BATCH_SIZE,
      page,
      depth: 0,
      overrideAccess: true,
    })

    if (docs.length === 0) break

    for (const doc of docs) {
      const user = doc as UtilisateurDoc
      const email = user.email
      const name = user.nom ?? 'Membre'

      if (!email) {
        totalFailed++
        continue
      }

      try {
        const element = createElement(LegalUpdateEmail, {
          userName: name,
          docs: docsToNotify,
          cguVersion,
          confVersion,
          cguNotes,
          confNotes,
        })
        const html = await render(element)
        const { error } = await resend.emails.send({
          from: fromEmail,
          to: email,
          subject: 'Mise à jour majeure de nos conditions — action requise',
          html,
          headers: {
            'X-Plausible-Event': 'legal.broadcast.sent',
          },
        })
        if (error) throw new Error(`Resend: ${error.message}`)
        totalSent++
      } catch (err) {
        totalFailed++
        logger.warn(
          { op: 'legal.broadcast.send-failed', email, err: String(err) },
          'legal.broadcast.send-failed',
        )
      }
    }

    if (docs.length < BATCH_SIZE) break
    page++

    // Petit délai entre les pages pour ne pas saturer Resend
    await new Promise<void>((resolve) => setTimeout(resolve, 500))
  }

  // Marque le broadcast comme terminé
  try {
    await payload.updateGlobal({
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Payload v3 slug type does not include dynamic legal globals
      slug: 'legal-revocation-flag' as any,
      data: {
        pendingBroadcast: false,
        broadcastCompleted: true,
      },
      overrideAccess: true,
    })
  } catch (err) {
    logger.error(
      { op: 'legal.broadcast.flag-update-failed', err: String(err) },
      'legal.broadcast.flag-update-failed',
    )
  }

  logger.info(
    {
      op: 'legal.broadcast.completed',
      totalSent,
      totalFailed,
      docs: docsToNotify,
    },
    'legal.broadcast.completed',
  )

  return NextResponse.json({ ok: true, totalSent, totalFailed })
}
