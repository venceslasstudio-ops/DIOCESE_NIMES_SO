import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { getRequestContext } from '@cloudflare/next-on-pages'

import { getPayload } from '@/lib/payload/getPayloadHMR'
import { verifyCancelToken } from '@/lib/email/cancel-token'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'

interface MinimalKV {
  get(key: string): Promise<string | null>
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>
}

function getKV(): MinimalKV | null {
  try {
    return getRequestContext().env.RATE_LIMIT_KV ?? null
  } catch {
    return null
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> },
): Promise<NextResponse> {
  const { token } = await params
  const ip = request.headers.get('cf-connecting-ip') ?? 'unknown'

  // Rate limit : 5 req/min/IP
  const { allowed } = await checkKVRateLimit(`cancel-inscription:${ip}`, 5, 60)
  if (!allowed) {
    return NextResponse.json(
      { error: 'Trop de tentatives. Réessayez dans une minute.' },
      { status: 429 },
    )
  }

  try {
    const payload = await getPayload()
    const { inscriptionId, utilisateurId } = await verifyCancelToken(token)

    // Vérifier token à usage unique
    const kv = getKV()
    if (kv) {
      const usedRaw = await kv.get('used_cancel_tokens')
      const usedSet = new Set<string>(usedRaw ? (JSON.parse(usedRaw) as string[]) : [])
      if (usedSet.has(inscriptionId)) {
        return NextResponse.json(
          { error: 'Ce lien a déjà été utilisé.' },
          { status: 400 },
        )
      }
    }

    // Vérifier que l'inscription existe et est active
    const inscription = await payload.findByID({
      collection: 'inscriptions',
      id: Number(inscriptionId),
    })

    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (inscription?.statut !== 'active') {
      return NextResponse.json(
        { error: 'Inscription introuvable ou déjà annulée.' },
        { status: 400 },
      )
    }

    // Défense en profondeur : vérifier que le token correspond à l'utilisateur de l'inscription
    const inscriptionUtilisateurId =
      typeof inscription.utilisateur === 'number'
        ? String(inscription.utilisateur)
        : String(inscription.utilisateur.id)

    if (inscriptionUtilisateurId !== utilisateurId) {
      logger.warn(
        { op: 'cancel.token.mismatch', inscriptionId, utilisateurId },
        'mismatch utilisateur dans token annulation',
      )
      return NextResponse.json(
        { error: 'Token invalide.' },
        { status: 400 },
      )
    }

    // Annuler l'inscription
    await payload.update({
      collection: 'inscriptions',
      id: Number(inscriptionId),
      data: { statut: 'annulee' },
    })

    // Marquer le token comme utilisé
    if (kv) {
      const usedRaw = await kv.get('used_cancel_tokens')
      const usedSet = new Set<string>(usedRaw ? (JSON.parse(usedRaw) as string[]) : [])
      usedSet.add(inscriptionId)
      await kv.put('used_cancel_tokens', JSON.stringify(Array.from(usedSet)), {
        expirationTtl: 8 * 24 * 3600, // 8 jours
      })
    }

    // Récupérer le slug de l'événement pour le redirect
    const evenement =
      typeof inscription.evenement === 'number'
        ? await payload.findByID({ collection: 'evenements', id: inscription.evenement })
        : inscription.evenement

    const slug = evenement.slug ?? String(evenement.id)
    const baseUrl = getEnv().NEXT_PUBLIC_SITE_URL

    return NextResponse.redirect(
      `${baseUrl}/communaute/calendrier/${slug}?cancelled=1`,
      302,
    )
  } catch (err) {
    const errMessage = err instanceof Error ? err.message : String(err)
    logger.warn({ op: 'cancel.failed', err: errMessage }, 'échec annulation via token')
    return NextResponse.json(
      { error: 'Lien invalide ou expiré.' },
      { status: 400 },
    )
  }
}
