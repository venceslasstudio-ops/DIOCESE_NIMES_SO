import 'server-only'

import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'
import config from '@payload-config'

import { createAdminClient } from '@/lib/supabase/server'
import { getLogger } from '@/lib/logger'
import type { ParishSlug } from '@/components/contributeur/primitives'
import type { ModerationTicket, VerificationRequest } from '@/payload-types'
import type { InboxItem, ModerationInbox } from './moderation-types'

const logger = getLogger({ requestId: 'system', route: 'c-moderation-inbox' })

const LIST_LIMIT = 100

/** Slugs Payload des paroisses → slugs des chips UI contributeur. */
const PARISH_SLUG_MAP: Record<string, ParishSlug> = {
  bethleem: 'bethleem',
  'notre-dame-des-enfants': 'nde-short',
  caissargues: 'caissargues',
  'saint-pierre': 'stpierre',
  'saint-cesaire': 'stcesaire',
}

export const MOTIF_LABELS: Record<ModerationTicket['motif'], string> = {
  inapproprie: 'Inapproprié',
  spam: 'Spam',
  hors_sujet: 'Hors-sujet',
  faux_profil: 'Faux profil',
  autre: 'Autre',
}

export const TICKET_STATUT_LABELS: Record<ModerationTicket['statut'], string> = {
  en_attente: 'En attente',
  en_traitement: 'En traitement',
  resolu: 'Résolu',
  rejete: 'Rejeté',
}

function truncate(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= max) return clean
  return `${clean.slice(0, max - 1).trimEnd()}…`
}

function userName(value: ModerationTicket['signalePar']): string | null {
  if (typeof value === 'object') {
    return value.nom
  }
  return null
}

function parishSlugOf(paroisse: VerificationRequest['paroisseFrequentee']): ParishSlug | null {
  if (typeof paroisse === 'object') {
    return PARISH_SLUG_MAP[paroisse.slug] ?? null
  }
  return null
}

interface CommentRow {
  id: string
  contenu: string
  created_at: string
  user_id: string | null
}

/**
 * Charge l'inbox unifiée de modération : signalements actifs, commentaires
 * flaggés (mêmes filtres que /api/admin/moderation/commentaires), demandes
 * de vérification et intentions de prière en attente. Tri global du plus
 * ancien au plus récent.
 *
 * L'appelant est responsable du contrôle d'accès (requireModerationAccess).
 */
export async function getModerationInbox(): Promise<ModerationInbox> {
  const payload = await getPayload({ config })
  const supabase = createAdminClient()

  const [tickets, flaggedRes, verifications, intentions] = await Promise.all([
    payload.find({
      collection: 'moderation-tickets',
      where: { statut: { in: ['en_attente', 'en_traitement'] } },
      sort: 'createdAt',
      limit: LIST_LIMIT,
      depth: 1,
      overrideAccess: true,
    }),
    supabase
      .from('annonce_commentaires')
      .select('id, contenu, created_at, user_id')
      .eq('is_flagged', true)
      .is('deleted_at', null)
      .order('created_at', { ascending: true })
      .limit(LIST_LIMIT),
    payload.find({
      collection: 'verification-requests',
      where: { status: { in: ['en_attente', 'en_traitement'] } },
      sort: 'createdAt',
      limit: LIST_LIMIT,
      depth: 1,
      overrideAccess: true,
    }),
    payload.find({
      collection: 'intentions-priere',
      where: { statut: { equals: 'pending' } },
      sort: 'createdAt',
      limit: LIST_LIMIT,
      depth: 0,
      overrideAccess: true,
    }),
  ])

  if (flaggedRes.error) {
    logger.error({ error: flaggedRes.error }, 'moderation_inbox_flagged_comments_error')
  }
  const flagged = (flaggedRes.data ?? []) as CommentRow[]

  // ── Enrichissements (3 lookups indépendants, en parallèle) ───────
  const ticketDocs = tickets.docs
  const commentTargetIds = ticketDocs.filter((t) => t.type === 'commentaire').map((t) => t.targetId)
  const annonceTargetIds = ticketDocs
    .filter((t) => t.type === 'annonce')
    .map((t) => Number(t.targetId))
    .filter((n) => !Number.isNaN(n))
  const authorIds = [...new Set(flagged.map((c) => c.user_id).filter(Boolean))] as string[]

  const commentContents = new Map<string, string>()
  const annonceTitles = new Map<number, string>()
  const authorNames = new Map<string, string>()

  await Promise.all([
    // Contenu des commentaires signalés
    (async () => {
      if (commentTargetIds.length === 0) return
      const { data } = await supabase
        .from('annonce_commentaires')
        .select('id, contenu')
        .in('id', commentTargetIds)
      for (const row of (data ?? []) as { id: string; contenu: string }[]) {
        commentContents.set(row.id, row.contenu)
      }
    })(),
    // Titres des annonces signalées
    (async () => {
      if (annonceTargetIds.length === 0) return
      const annonces = await payload.find({
        collection: 'annonces',
        where: { id: { in: annonceTargetIds } },
        limit: annonceTargetIds.length,
        depth: 0,
        overrideAccess: true,
      })
      for (const doc of annonces.docs as { id: number; titre?: string | null }[]) {
        annonceTitles.set(doc.id, doc.titre ?? `Annonce #${doc.id}`)
      }
    })(),
    // Auteurs des commentaires flaggés
    (async () => {
      if (authorIds.length === 0) return
      const { data } = await supabase
        .from('public_profiles')
        .select('user_id, nom')
        .in('user_id', authorIds)
      for (const row of (data ?? []) as { user_id: string; nom: string | null }[]) {
        if (row.nom) authorNames.set(row.user_id, row.nom)
      }
    })(),
  ])

  // ── Normalisation ────────────────────────────────────────────────
  const signalementItems: InboxItem[] = ticketDocs.map((t) => {
    const excerpt =
      t.type === 'commentaire'
        ? (commentContents.get(t.targetId) ?? t.details ?? null)
        : (annonceTitles.get(Number(t.targetId)) ?? t.details ?? null)
    const reporter = userName(t.signalePar)
    return {
      kind: 'signalement',
      id: String(t.id),
      title: t.type === 'commentaire' ? 'Commentaire signalé' : 'Annonce signalée',
      excerpt: excerpt ? truncate(excerpt) : null,
      meta: reporter ? `Signalé par ${reporter}` : 'Signalement utilisateur',
      tag: MOTIF_LABELS[t.motif],
      tagWarn: true,
      createdAt: t.createdAt,
      parish: null,
      href: `/c/moderation/signalements/${String(t.id)}`,
    }
  })

  // Un commentaire flaggé déjà couvert par un signalement actif n'apparaît
  // qu'une fois (le ticket porte plus de contexte).
  const ticketedCommentIds = new Set(commentTargetIds)
  const commentItems: InboxItem[] = flagged
    .filter((c) => !ticketedCommentIds.has(c.id))
    .map((c) => ({
      kind: 'commentaire',
      id: c.id,
      title: 'Commentaire retenu par le filtre',
      excerpt: truncate(c.contenu),
      meta: c.user_id ? `Par ${authorNames.get(c.user_id) ?? 'un paroissien'}` : null,
      tag: 'Filtre auto',
      tagWarn: false,
      createdAt: c.created_at,
      parish: null,
      href: null,
    }))

  const verificationItems: InboxItem[] = verifications.docs.map((v) => ({
    kind: 'verification',
    id: String(v.id),
    title: `Vérification de compte · ${v.nomComplet}`,
    excerpt: v.commentOnMeConnait ? truncate(v.commentOnMeConnait) : null,
    meta: v.status === 'en_traitement' ? 'En traitement' : 'Nouvelle demande',
    tag: null,
    tagWarn: false,
    createdAt: v.createdAt,
    parish: parishSlugOf(v.paroisseFrequentee),
    href: `/c/moderation/verifications/${String(v.id)}`,
  }))

  const intentionItems: InboxItem[] = intentions.docs.map((i) => ({
    kind: 'intention',
    id: String(i.id),
    title: 'Intention de prière',
    excerpt: truncate(i.texte),
    meta: i.anonyme ? 'Anonyme' : (i.prenom ?? null),
    tag: i.flaggedForModeration ? 'Filtre auto' : null,
    tagWarn: Boolean(i.flaggedForModeration),
    createdAt: i.createdAt,
    parish: null,
    href: null,
  }))

  const items = [
    ...signalementItems,
    ...commentItems,
    ...verificationItems,
    ...intentionItems,
  ].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())

  return {
    items,
    counts: {
      total: items.length,
      signalements: signalementItems.length,
      commentaires: commentItems.length,
      verifications: verificationItems.length,
      intentions: intentionItems.length,
    },
  }
}

/** Tag de cache de l'inbox de modération — invalidé par toute décision de modération. */
export const MODERATION_CACHE_TAG = 'c-moderation'

/**
 * Version cachée de l'inbox (30 s + tag `c-moderation`). Données globales
 * (identiques pour tous les modérateurs) — pas de cache par utilisateur à
 * keyer ici. Source unique des compteurs : page /c/moderation, tuiles et
 * badge dock des dashboards — garantit la cohérence visuelle (M9).
 */
export const getModerationInboxCached = unstable_cache(getModerationInbox, ['c-moderation-inbox'], {
  revalidate: 30,
  tags: [MODERATION_CACHE_TAG],
})
