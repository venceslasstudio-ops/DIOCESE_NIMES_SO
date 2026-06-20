export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { verifyCronToken } from '@/lib/push/cron-auth'
import { logger } from '@/lib/logger'
import { extractPlainText } from '@/lib/payload/lexical'
import { isTtsConfigured, synthesizeHomelie } from '@/lib/tts/google'

/**
 * POST /api/cron/generate-homelie-audio
 *
 * Déclenché toutes les 10 min par le worker Cloudflare (crons/). Prend UNE
 * homélie `audioStatus: pending`, synthétise son texte en MP3 (Google TTS
 * Chirp 3 HD fr-FR, voix prédéfinie), enregistre l'audio comme média
 * (Supabase Storage via l'adapter), puis lie le média à l'homélie
 * (`audioStatus: done`, `audioGenere: true`).
 *
 * - Une homélie par invocation : ~9 000 caractères ≈ 2-3 requêtes TTS de
 *   1-3 s, très loin de maxDuration=60. Le backlog se résorbe au fil des
 *   passages du cron.
 * - Sans GOOGLE_TTS_API_KEY : no-op propre, les homélies restent en pending.
 * - Échec : `audioStatus: error` + `ttsError` (visible dans /c et /admin) ;
 *   « Régénérer » côté UI remet en pending.
 */
export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization')
  if (!verifyCronToken(authHeader)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  if (!isTtsConfigured()) {
    return NextResponse.json({ skipped: true, reason: 'GOOGLE_TTS_API_KEY absente' })
  }

  const payload = await getPayload({ config })

  const pending = await payload.find({
    collection: 'homelies',
    where: { audioStatus: { equals: 'pending' } },
    sort: 'updatedAt',
    limit: 1,
    depth: 1,
    overrideAccess: true,
  })

  const homelie = pending.docs[0]
  if (!homelie) {
    return NextResponse.json({ processed: 0, backlog: 0 })
  }

  const texte = extractPlainText(homelie.transcript)
  if (texte.length < 100) {
    await payload.update({
      collection: 'homelies',
      id: homelie.id,
      data: { audioStatus: 'error', ttsError: 'Texte trop court pour la synthèse (min 100 car.)' },
      context: { ttsGeneration: true },
      overrideAccess: true,
    })
    return NextResponse.json({ processed: 0, error: 'texte trop court', id: homelie.id })
  }

  // Verrou optimiste : pending → processing (un second passage du cron ne
  // reprendra pas cette homélie).
  await payload.update({
    collection: 'homelies',
    id: homelie.id,
    data: { audioStatus: 'processing', ttsError: null },
    context: { ttsGeneration: true },
    overrideAccess: true,
  })

  const startMs = performance.now()
  try {
    const { audio, requests, characters } = await synthesizeHomelie(texte)

    const paroisseId = typeof homelie.paroisse === 'object' ? homelie.paroisse.id : homelie.paroisse

    const dateStr = typeof homelie.date === 'string' ? homelie.date.slice(0, 10) : 'sans-date'
    const media = await payload.create({
      collection: 'medias',
      data: {
        alt: `Homélie « ${homelie.titre} » — lecture audio générée`,
        category: 'audio-homelie',
        paroisse: paroisseId,
      },
      file: {
        data: audio,
        mimetype: 'audio/mpeg',
        name: `homelie-${dateStr}-${String(homelie.id)}.mp3`,
        size: audio.length,
      },
      overrideAccess: true,
    })

    await payload.update({
      collection: 'homelies',
      id: homelie.id,
      data: { audio: media.id, audioStatus: 'done', audioGenere: true, ttsError: null },
      context: { ttsGeneration: true },
      overrideAccess: true,
    })

    const durationMs = Math.round(performance.now() - startMs)
    logger.info(
      { homelieId: homelie.id, mediaId: media.id, requests, characters, durationMs },
      'homelie.tts.generated',
    )
    return NextResponse.json({
      processed: 1,
      id: homelie.id,
      mediaId: media.id,
      characters,
      durationMs,
      backlog: pending.totalDocs - 1,
    })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erreur inconnue'
    logger.error({ err, homelieId: homelie.id }, 'homelie.tts.failed')
    await payload
      .update({
        collection: 'homelies',
        id: homelie.id,
        data: { audioStatus: 'error', ttsError: message.slice(0, 250) },
        context: { ttsGeneration: true },
        overrideAccess: true,
      })
      .catch(() => undefined)
    return NextResponse.json({ processed: 0, error: message, id: homelie.id }, { status: 500 })
  }
}
