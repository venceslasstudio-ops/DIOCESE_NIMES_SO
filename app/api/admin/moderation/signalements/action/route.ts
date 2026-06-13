import { revalidateTag } from 'next/cache'
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { createServerClient } from '@/lib/supabase/server'
import { isModerateur, isPretre, isSuperAdmin } from '@/lib/payload/access'
import { getLogger } from '@/lib/logger'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'

export const dynamic = 'force-dynamic'

const logger = getLogger({ requestId: 'system', route: 'signalement-action' })

function checkCsrf(req: Request): boolean {
  const origin = req.headers.get('origin') ?? ''
  const allowed = process.env.NEXT_PUBLIC_SITE_URL ?? ''
  if (!allowed) return true // dev mode
  return origin === allowed || origin.startsWith(allowed)
}

export async function POST(req: Request) {
  try {
    const supabase = await createServerClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    const payload = await getPayload({ config: configPromise })
    const fullUser = await payload.findByID({
      collection: 'utilisateurs',
      id: user.id,
    })

    if (!isSuperAdmin(fullUser) && !isPretre(fullUser) && !isModerateur(fullUser)) {
      return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })
    }

    // Rate-limit : 60 actions / heure / modérateur
    const rl = await checkKVRateLimit(String(fullUser.id), 60, 3600, 'mod-action')
    if (!rl.allowed) {
      return NextResponse.json({ error: "Trop d'actions. Réessayez plus tard." }, { status: 429 })
    }

    // CSRF
    if (!checkCsrf(req)) {
      return NextResponse.json({ error: 'CSRF détecté' }, { status: 403 })
    }

    const body: {
      ticketId?: string | number
      action?: 'take' | 'resolve' | 'reject'
      note?: string
    } = await req.json()
    const { ticketId, action, note } = body

    if (!ticketId) {
      return NextResponse.json({ error: 'ticketId requis' }, { status: 400 })
    }

    const ticket = await payload
      .findByID({
        collection: 'moderation-tickets',
        id: ticketId,
      })
      .catch(() => null)

    if (!ticket) {
      return NextResponse.json({ error: 'Ticket introuvable' }, { status: 404 })
    }

    // Anti-self-moderate : ne pas permettre de modérer un ticket où on est signaleur
    const signalePar = (ticket as { signalePar?: string | number | { id: string | number } | null })
      .signalePar
    const targetId = (ticket as { targetId?: string }).targetId
    const ticketType = (ticket as { type?: string }).type
    const signaleParId =
      typeof signalePar === 'object' && signalePar !== null ? signalePar.id : signalePar

    if (String(signaleParId) === String(fullUser.id)) {
      return NextResponse.json(
        { error: 'Vous ne pouvez pas modérer votre propre signalement.' },
        { status: 403 },
      )
    }

    // Anti-self-moderate : vérifier si le modérateur est l'auteur de la cible
    if (targetId) {
      if (ticketType === 'commentaire') {
        const { data: comment } = await supabase
          .from('annonce_commentaires')
          .select('user_id')
          .eq('id', targetId)
          .single()
        if (comment?.user_id === user.id) {
          return NextResponse.json(
            { error: 'Vous ne pouvez pas modérer votre propre contenu.' },
            { status: 403 },
          )
        }
      } else if (ticketType === 'annonce') {
        try {
          const targetIdNum = Number(targetId)
          if (!Number.isNaN(targetIdNum)) {
            const annonce = await payload.findByID({
              collection: 'annonces',
              id: targetIdNum,
            })
            const auteurField = (
              annonce as { auteur?: string | number | { id: string | number } | null }
            ).auteur
            const auteurId =
              typeof auteurField === 'object' && auteurField !== null ? auteurField.id : auteurField
            if (String(auteurId) === String(fullUser.id)) {
              return NextResponse.json(
                { error: 'Vous ne pouvez pas modérer votre propre contenu.' },
                { status: 403 },
              )
            }
          }
        } catch {
          // ignore missing target
        }
      }
    }

    // Idempotence : un ticket déjà clos ne se réécrit pas en silence
    // (double-clic, deux modérateurs simultanés) — 409 explicite.
    const currentStatut = (ticket as { statut?: string }).statut
    if (currentStatut === 'resolu' || currentStatut === 'rejete') {
      return NextResponse.json(
        { error: 'Ce signalement a déjà été traité par un modérateur.', statut: currentStatut },
        { status: 409 },
      )
    }
    if (action === 'take' && currentStatut === 'en_traitement') {
      return NextResponse.json(
        { error: 'Ce signalement est déjà pris en charge.', statut: currentStatut },
        { status: 409 },
      )
    }

    const newStatut =
      action === 'take' ? 'en_traitement' : action === 'resolve' ? 'resolu' : 'rejete'

    const updateData: Record<string, unknown> = { statut: newStatut }
    if (note) updateData.noteModerateur = note

    // `user` est indispensable : les hooks beforeChange (traitePar) et
    // afterChange (audit-logs) ne tracent rien sans req.user (K4).
    await payload.update({
      collection: 'moderation-tickets',
      id: ticketId,
      data: updateData,
      user: fullUser,
      overrideAccess: true,
    })

    // Invalide les compteurs cachés de l'espace contributeur (inbox, tuiles, badges).
    revalidateTag('c-moderation')

    const durationMs = 0 // on ne mesure pas ici

    if (action === 'take') {
      logger.info({ moderatorId: fullUser.id, ticketId }, 'moderation.ticket.taken')
    } else if (action === 'resolve') {
      logger.info(
        { moderatorId: fullUser.id, ticketId, action, durationMs },
        'moderation.ticket.resolved',
      )
    } else {
      logger.info(
        { moderatorId: fullUser.id, ticketId, reason: note ?? '' },
        'moderation.ticket.rejected',
      )
    }

    return NextResponse.json({ success: true, statut: newStatut })
  } catch (error) {
    logger.error({ error }, 'signalement_action_error')
    return NextResponse.json({ error: 'Erreur interne' }, { status: 500 })
  }
}
