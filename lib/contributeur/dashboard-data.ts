import 'server-only'

import { unstable_cache } from 'next/cache'
import { getPayload, type CollectionSlug, type Payload, type Where } from 'payload'
import config from '@payload-config'

import type { Annonce, Evenement, Homelie, Paroisse } from '@/payload-types'
import type { Status } from '@/components/contributeur/primitives'

import { getModerationInboxCached } from './moderation-data'

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

export interface TodoCounts {
  /** Annonces en statut `review` (workflow draft → review → published). */
  brouillonsAValider: number
  /** Signalements actifs (`en_attente` + `en_traitement`) — aligné sur l'inbox. */
  signalements: number
  /** Commentaires retenus par le filtre auto (hors signalements) — aligné sur l'inbox. */
  commentaires: number
  /** Intentions de prière en statut `pending`. */
  intentions: number
  /** Demandes de vérification (`en_attente` + `en_traitement`) — aligné sur l'inbox. */
  verifications: number
  /** Inscriptions actives créées au cours des 7 derniers jours. */
  inscriptions7j: number
}

export interface MyPendingCounts {
  /** Mes annonces envoyées en validation (statut `review`). */
  enValidation: number
  /** Mes annonces encore en brouillon (statut `draft`). */
  brouillons: number
}

export interface OverviewStats {
  annoncesPubliees: number
  evenementsAVenir: number
  comptesVerifies: number
  ticketsResolus30j: number
}

export type ActivityKind = 'annonce' | 'evenement' | 'homelie'

export interface ActivityItem {
  id: string
  kind: ActivityKind
  titre: string
  paroisseLabel: string
  paroisseColor: string
  status: Status
  updatedAt: string
}

// ─────────────────────────────────────────────────────────────
// Internals
// ─────────────────────────────────────────────────────────────

const DAY_MS = 86_400_000

async function safeCount(
  payload: Payload,
  collection: CollectionSlug,
  where: Where,
): Promise<number> {
  try {
    const { totalDocs } = await payload.count({ collection, where, overrideAccess: true })
    return totalDocs
  } catch {
    return 0
  }
}

const PARISH_COLOR: Record<string, string> = {
  bethleem: 'var(--p-bethleem)',
  'notre-dame-des-enfants': 'var(--p-nde)',
  caissargues: 'var(--p-caissargues)',
  'saint-pierre': 'var(--p-stpierre)',
  'saint-cesaire': 'var(--p-stcesaire)',
}

function parishColor(slug?: string | null): string {
  if (!slug) return 'var(--c-primary)'
  return PARISH_COLOR[slug] ?? 'var(--c-primary)'
}

function parishLabelOf(p: number | Paroisse | null | undefined): string {
  if (p && typeof p === 'object') return p.nomCourt ?? p.nom
  return 'Paroisse'
}

function parishSlugOf(p: number | Paroisse | null | undefined): string | null {
  return p && typeof p === 'object' ? p.slug : null
}

const ANNONCE_STATUS: Record<Annonce['statut'], Status> = {
  draft: 'draft',
  review: 'pending',
  scheduled: 'scheduled',
  published: 'published',
  archived: 'archived',
}

function evenementStatus(statut: Evenement['statut']): Status {
  if (statut === 'published') return 'published'
  if (statut === 'scheduled') return 'scheduled'
  if (statut === 'annule') return 'archived'
  return 'draft'
}

// ─────────────────────────────────────────────────────────────
// Compteurs « À faire maintenant »
// ─────────────────────────────────────────────────────────────

/**
 * Compteurs non-modération (contenu + inscriptions), cachés 30 s.
 * Données globales (overrideAccess) servies aux rôles staff uniquement —
 * pas de donnée par-utilisateur, pas de key à ajouter.
 */
const getContentTodoCountsCached = unstable_cache(
  async () => {
    const payload = await getPayload({ config })
    const since7j = new Date(Date.now() - 7 * DAY_MS).toISOString()
    // « À relire » couvre les 3 collections à workflow review (K2).
    const [annoncesReview, evenementsReview, vieParoisseReview, inscriptions7j] = await Promise.all(
      [
        safeCount(payload, 'annonces', { statut: { equals: 'review' } }),
        safeCount(payload, 'evenements', { statut: { equals: 'review' } }),
        safeCount(payload, 'vie-paroisse', { statut: { equals: 'review' } }),
        safeCount(payload, 'inscriptions', {
          and: [{ createdAt: { greater_than_equal: since7j } }, { statut: { equals: 'active' } }],
        }),
      ],
    )
    return {
      brouillonsAValider: annoncesReview + evenementsReview + vieParoisseReview,
      inscriptions7j,
    }
  },
  ['c-todo-content-counts'],
  { revalidate: 30, tags: ['c-todo'] },
)

/**
 * Compteurs du dashboard. Les chiffres de modération proviennent de la MÊME
 * source cachée que la page /c/moderation (`getModerationInboxCached`) :
 * tuiles dashboard, badge dock et en-tête « À traiter » affichent donc
 * toujours les mêmes valeurs (M9).
 */
export async function getTodoCounts(): Promise<TodoCounts> {
  const [content, inbox] = await Promise.all([
    getContentTodoCountsCached(),
    getModerationInboxCached().catch(() => null),
  ])
  return {
    ...content,
    signalements: inbox?.counts.signalements ?? 0,
    commentaires: inbox?.counts.commentaires ?? 0,
    intentions: inbox?.counts.intentions ?? 0,
    verifications: inbox?.counts.verifications ?? 0,
  }
}

// ─────────────────────────────────────────────────────────────
// Compteurs personnels (contributeur)
// ─────────────────────────────────────────────────────────────

/** Caché 30 s, keyé par auteur — jamais de cache croisé entre utilisateurs. */
export async function getMyPendingCounts(auteurId?: number): Promise<MyPendingCounts> {
  const cached = unstable_cache(
    async () => {
      const payload = await getPayload({ config })
      const scope = (statut: string, auteurField = 'auteur'): Where =>
        auteurId
          ? { and: [{ [auteurField]: { equals: auteurId } }, { statut: { equals: statut } }] }
          : { statut: { equals: statut } }
      // K2 : « En validation » et « Brouillons » couvrent les 3 collections
      // à workflow review (annonces, événements, vie-paroisse).
      const [aR, eR, vR, aD, eD, vD] = await Promise.all([
        safeCount(payload, 'annonces', scope('review')),
        safeCount(payload, 'evenements', scope('review', 'createdBy')),
        safeCount(payload, 'vie-paroisse', scope('review', 'createdBy')),
        safeCount(payload, 'annonces', scope('draft')),
        safeCount(payload, 'evenements', scope('draft', 'createdBy')),
        safeCount(payload, 'vie-paroisse', scope('draft', 'createdBy')),
      ])
      return { enValidation: aR + eR + vR, brouillons: aD + eD + vD }
    },
    ['c-my-pending', auteurId === undefined ? 'demo' : String(auteurId)],
    { revalidate: 30, tags: ['c-todo'] },
  )
  return cached()
}

// ─────────────────────────────────────────────────────────────
// Vue d'ensemble (super-admin)
// ─────────────────────────────────────────────────────────────

/** Statistiques globales, cachées 60 s (tag `c-moderation` : tickets résolus). */
export const getOverviewStats = unstable_cache(
  async (): Promise<OverviewStats> => {
    const payload = await getPayload({ config })
    const now = new Date().toISOString()
    const since30j = new Date(Date.now() - 30 * DAY_MS).toISOString()
    const [annoncesPubliees, evenementsAVenir, comptesVerifies, ticketsResolus30j] =
      await Promise.all([
        safeCount(payload, 'annonces', { statut: { equals: 'published' } }),
        safeCount(payload, 'evenements', {
          and: [{ statut: { equals: 'published' } }, { dateDebut: { greater_than_equal: now } }],
        }),
        safeCount(payload, 'utilisateurs', {
          and: [{ verifie: { equals: true } }, { archived: { equals: false } }],
        }),
        safeCount(payload, 'moderation-tickets', {
          and: [{ statut: { equals: 'resolu' } }, { updatedAt: { greater_than_equal: since30j } }],
        }),
      ])
    return { annoncesPubliees, evenementsAVenir, comptesVerifies, ticketsResolus30j }
  },
  ['c-overview-stats'],
  { revalidate: 60, tags: ['c-todo', 'c-moderation'] },
)

// ─────────────────────────────────────────────────────────────
// Alertes non lues (cloche top bar)
// ─────────────────────────────────────────────────────────────

/** Tag de cache du compteur d'alertes d'un utilisateur. */
export function alertsCacheTag(userId: number): string {
  return `c-alerts-${String(userId)}`
}

/**
 * Badge de la cloche = notifications in-app non lues, uniquement.
 * Caché 30 s, keyé par utilisateur ; invalidé via `alertsCacheTag` quand une
 * notification est créée ou marquée lue.
 */
export async function getUnreadAlertsCount(userId?: number): Promise<number> {
  if (!userId) return 0
  const cached = unstable_cache(
    async () => {
      const payload = await getPayload({ config })
      return safeCount(payload, 'notifications', {
        and: [{ user: { equals: userId } }, { read: { equals: false } }],
      })
    },
    ['c-unread-alerts', String(userId)],
    { revalidate: 30, tags: [alertsCacheTag(userId)] },
  )
  return cached()
}

// ─────────────────────────────────────────────────────────────
// « Mon activité » — 5 derniers documents, toutes collections
// ─────────────────────────────────────────────────────────────

interface ActivityOptions {
  /** Filtre les annonces sur cet auteur (absent en mode démo : annonces récentes). */
  auteurId?: number
  /**
   * Inclut événements et homélies (collections sans champ auteur) : pertinent
   * pour les rôles qui pilotent tout le contenu (prêtre, super-admin).
   */
  includeNonAuthored?: boolean
}

export async function getMyActivity(
  payload: Payload,
  { auteurId, includeNonAuthored = false }: ActivityOptions = {},
): Promise<ActivityItem[]> {
  const limit = 5

  const annoncesPromise: Promise<ActivityItem[]> = payload
    .find({
      collection: 'annonces',
      where: auteurId ? { auteur: { equals: auteurId } } : {},
      sort: '-updatedAt',
      limit,
      depth: 1,
      overrideAccess: true,
    })
    .then(({ docs }) =>
      docs.map((a) => ({
        id: `annonce-${a.id}`,
        kind: 'annonce' as const,
        titre: a.titre,
        paroisseLabel: parishLabelOf(a.paroisse),
        paroisseColor: parishColor(parishSlugOf(a.paroisse)),
        status: ANNONCE_STATUS[a.statut],
        updatedAt: a.updatedAt,
      })),
    )
    .catch(() => [])

  const evenementsPromise: Promise<ActivityItem[]> = !includeNonAuthored
    ? Promise.resolve([])
    : payload
        .find({
          collection: 'evenements',
          sort: '-updatedAt',
          limit,
          depth: 1,
          overrideAccess: true,
        })
        .then(({ docs }) =>
          docs.map((e) => {
            const paroisses = e.paroisses.filter((p): p is Paroisse => typeof p === 'object')
            const label =
              paroisses.length > 1
                ? `${paroisses.length} paroisses`
                : parishLabelOf(paroisses[0] ?? null)
            return {
              id: `evenement-${e.id}`,
              kind: 'evenement' as const,
              titre: e.titre,
              paroisseLabel: label,
              paroisseColor: parishColor(paroisses[0]?.slug ?? null),
              status: evenementStatus(e.statut),
              updatedAt: e.updatedAt,
            }
          }),
        )
        .catch(() => [])

  const homeliesPromise: Promise<ActivityItem[]> = !includeNonAuthored
    ? Promise.resolve([])
    : payload
        .find({
          collection: 'homelies',
          sort: '-updatedAt',
          limit,
          depth: 1,
          overrideAccess: true,
        })
        .then(({ docs }) =>
          docs.map((h: Homelie) => ({
            id: `homelie-${h.id}`,
            kind: 'homelie' as const,
            titre: h.titre,
            paroisseLabel: parishLabelOf(h.paroisse),
            paroisseColor: parishColor(parishSlugOf(h.paroisse)),
            status: 'published' as const,
            updatedAt: h.updatedAt,
          })),
        )
        .catch(() => [])

  const [annonces, evenements, homelies] = await Promise.all([
    annoncesPromise,
    evenementsPromise,
    homeliesPromise,
  ])

  return [...annonces, ...evenements, ...homelies]
    .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))
    .slice(0, limit)
}
