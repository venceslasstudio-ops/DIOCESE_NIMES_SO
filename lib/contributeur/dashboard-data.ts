import 'server-only'

import type { CollectionSlug, Payload, Where } from 'payload'

import type { Annonce, Evenement, Homelie, Paroisse } from '@/payload-types'
import type { Status } from '@/components/contributeur/primitives'

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

export interface TodoCounts {
  /** Annonces en statut `review` (workflow draft → review → published). */
  brouillonsAValider: number
  /** Tickets de modération en statut `en_attente`. */
  signalements: number
  /** Intentions de prière en statut `pending`. */
  intentions: number
  /** Demandes de vérification de compte en statut `en_attente`. */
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

export async function getTodoCounts(payload: Payload): Promise<TodoCounts> {
  const since7j = new Date(Date.now() - 7 * DAY_MS).toISOString()
  const [brouillonsAValider, signalements, intentions, verifications, inscriptions7j] =
    await Promise.all([
      safeCount(payload, 'annonces', { statut: { equals: 'review' } }),
      safeCount(payload, 'moderation-tickets', { statut: { equals: 'en_attente' } }),
      safeCount(payload, 'intentions-priere', { statut: { equals: 'pending' } }),
      safeCount(payload, 'verification-requests', { status: { equals: 'en_attente' } }),
      safeCount(payload, 'inscriptions', {
        and: [{ createdAt: { greater_than_equal: since7j } }, { statut: { equals: 'active' } }],
      }),
    ])
  return { brouillonsAValider, signalements, intentions, verifications, inscriptions7j }
}

// ─────────────────────────────────────────────────────────────
// Compteurs personnels (contributeur)
// ─────────────────────────────────────────────────────────────

export async function getMyPendingCounts(
  payload: Payload,
  auteurId?: number,
): Promise<MyPendingCounts> {
  const scope = (statut: Annonce['statut']): Where =>
    auteurId
      ? { and: [{ auteur: { equals: auteurId } }, { statut: { equals: statut } }] }
      : { statut: { equals: statut } }
  const [enValidation, brouillons] = await Promise.all([
    safeCount(payload, 'annonces', scope('review')),
    safeCount(payload, 'annonces', scope('draft')),
  ])
  return { enValidation, brouillons }
}

// ─────────────────────────────────────────────────────────────
// Vue d'ensemble (super-admin)
// ─────────────────────────────────────────────────────────────

export async function getOverviewStats(payload: Payload): Promise<OverviewStats> {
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
}

// ─────────────────────────────────────────────────────────────
// Alertes non lues (cloche top bar)
// ─────────────────────────────────────────────────────────────

export async function getUnreadAlertsCount(payload: Payload, userId?: number): Promise<number> {
  if (!userId) return 0
  return safeCount(payload, 'notifications', {
    and: [{ user: { equals: userId } }, { read: { equals: false } }],
  })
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
