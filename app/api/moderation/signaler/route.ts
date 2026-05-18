import { type NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { createServerClient } from '@/lib/supabase/server'
import sanitizeHtml from 'sanitize-html'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { getEnv } from '@/lib/env'
import { getLogger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

const logger = getLogger({ requestId: 'system', route: 'signaler-api' })

const signalementSchema = z.object({
  type: z.enum(['commentaire', 'annonce']),
  targetId: z.string().min(1),
  motif: z.enum(['inapproprie', 'spam', 'hors_sujet', 'faux_profil', 'autre']),
  details: z.string().max(500).optional(),
})

export async function POST(req: NextRequest) {
  try {
    const supabase = await createServerClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError ?? !user) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    // Rate Limiting via Cloudflare KV (5 signalements / heure / user)
    const { allowed, retryAfterSeconds } = await checkKVRateLimit(user.id, 5, 3600, 'signalement')
    if (!allowed) {
      return NextResponse.json(
        { error: 'Trop de signalements. Veuillez réessayer plus tard.' },
        {
          status: 429,
          headers: {
            'X-RateLimit-Limit': '5',
            'X-RateLimit-Remaining': '0',
            'Retry-After': String(retryAfterSeconds),
          },
        },
      )
    }

    let body: unknown
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ error: 'Données invalides' }, { status: 400 })
    }

    const parsed = signalementSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Données invalides', details: parsed.error.issues },
        { status: 400 },
      )
    }

    const { type, targetId, motif, details } = parsed.data

    const payload = await getPayload({ config: configPromise })

    // Résoudre l'utilisateur Payload depuis l'UID Supabase
    const { docs: users } = await payload.find({
      collection: 'utilisateurs',

      where: { supabase_uid: { equals: user.id } },
      limit: 1,
    })

    if (users.length === 0) {
      return NextResponse.json({ error: 'Utilisateur introuvable' }, { status: 401 })
    }

    // users.length > 0 checked above
    const payloadUserId = users[0]!.id // eslint-disable-line @typescript-eslint/no-non-null-assertion

    // Vérification de l'existence du target + récupération de l'auteur pour anti-auto-signalement
    let auteurPayloadId: string | number | null = null

    if (type === 'annonce') {
      const targetIdNum = Number(targetId)
      if (!Number.isInteger(targetIdNum) || targetIdNum <= 0) {
        return NextResponse.json({ error: 'Format ID annonce invalide' }, { status: 400 })
      }
      try {
        const annonce = await payload.findByID({
          collection: 'annonces',
          id: targetIdNum,
        })
        const auteurField = annonce.auteur
        if (typeof auteurField === 'object' && auteurField !== null && 'id' in auteurField) {
          auteurPayloadId = (auteurField as { id: string | number }).id
        } else if (typeof auteurField === 'string' || typeof auteurField === 'number') {
          auteurPayloadId = auteurField
        }
      } catch {
        return NextResponse.json({ error: 'Contenu introuvable' }, { status: 404 })
      }
    } else {
      const { data: commentaire, error: commentError } = await supabase
        .from('annonce_commentaires')
        .select('id, auteur_payload_id')
        .eq('id', targetId)
        .single()
      if (commentError ?? !commentaire) {
        return NextResponse.json({ error: 'Contenu introuvable' }, { status: 404 })
      }
      auteurPayloadId =
        (commentaire as { id: string; auteur_payload_id?: string | null }).auteur_payload_id ?? null
    }

    // Anti auto-signalement — vérification server-side stricte
    if (auteurPayloadId !== null && String(auteurPayloadId) === String(payloadUserId)) {
      return NextResponse.json(
        { error: 'Vous ne pouvez pas signaler votre propre contenu.' },
        { status: 400 },
      )
    }

    // Vérification anti-doublon 24h
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
    const existingReport = await payload.find({
      collection: 'moderation-tickets',
      where: {
        and: [
          { targetId: { equals: targetId } },
          { signalePar: { equals: payloadUserId } },
          { createdAt: { greater_than: twentyFourHoursAgo } },
        ],
      },
      limit: 1,
    })

    if (existingReport.totalDocs > 0) {
      return NextResponse.json(
        { error: 'Vous avez déjà signalé ce contenu récemment.' },
        { status: 400 },
      )
    }

    const sanitizedDetails = details
      ? sanitizeHtml(details, { allowedTags: [], allowedAttributes: {} })
      : undefined

    const ticket = await payload.create({
      collection: 'moderation-tickets',
      data: {
        type,
        targetId,
        motif,
        details: sanitizedDetails,
        signalePar: payloadUserId,
        statut: 'en_attente',
      },
    })

    // Observabilité : log structuré
    logger.warn(
      {
        moderation_ticket: {
          ticketId: ticket.id,
          type,
          targetId,
          motif,
          signalePar: payloadUserId,
          hasDetails: !!sanitizedDetails,
        },
      },
      'moderation_ticket_created',
    )

    // Observabilité : Plausible event (fire-and-forget)
    const env = getEnv()
    if (env.NEXT_PUBLIC_SITE_URL && env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN) {
      void fetch('https://plausible.io/api/event', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': req.headers.get('User-Agent') ?? 'Mozilla/5.0',
          'X-Forwarded-For': req.headers.get('x-forwarded-for') ?? '127.0.0.1',
        },
        body: JSON.stringify({
          name: 'Report Submitted',
          url: `${env.NEXT_PUBLIC_SITE_URL}/api/moderation/signaler`,
          domain: env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN,
          props: { motif, type },
        }),
      }).catch((err: unknown) => {
        logger.error({ err }, 'plausible_event_failed')
      })
    }

    return NextResponse.json({
      success: true,
      message: 'Votre signalement a été transmis à nos modérateurs.',
      ticketId: ticket.id,
    })
  } catch (error: unknown) {
    logger.error({ error }, 'signaler_api_error')
    return NextResponse.json({ error: 'Erreur interne du serveur' }, { status: 500 })
  }
}
