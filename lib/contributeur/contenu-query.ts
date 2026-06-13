/**
 * Bibliothèque unifiée de contenu (/c/contenu) — requêtes Payload.
 *
 * Le scoping s'appuie sur l'access control des collections : on passe
 * `user` + `overrideAccess: false` à `payload.find`, qui applique les
 * contraintes `where` retournées par les fonctions d'access (contributeur
 * limité à ses paroissesContrib / ses propres documents).
 *
 * Mode démo (dev uniquement, sans session) : `overrideAccess: true`.
 */
import 'server-only'

import { getPayload, type Payload, type Where } from 'payload'
import config from '@payload-config'

import type {
  Annonce,
  Evenement,
  Groupe,
  Mission,
  Paroisse,
  Utilisateur,
  VieParoisse,
} from '@/payload-types'
import type { Status } from '@/components/contributeur/primitives'

import {
  CONTENU_TYPES,
  TYPE_CONFIG,
  type ContenuItem,
  type ContenuParoisseRef,
  type ContenuType,
  type StatutFilter,
} from './contenu-config'

export const CONTENU_PAGE_SIZE = 20

export interface FetchContenuOptions {
  /** `null` = mode démo (dev uniquement) : pas de scoping. */
  user: Utilisateur | null
  type: ContenuType | 'tous'
  statut: StatutFilter
  q: string
  /**
   * Curseur de pagination : `updatedAt` (ISO) du dernier item affiché.
   * Seuls les documents strictement plus anciens sont retournés — coût
   * constant par page (PAGE_SIZE par collection), contrairement à l'ancien
   * `limit = PAGE_SIZE × page`.
   */
  cursor: string | null
}

export interface ContenuResult {
  items: ContenuItem[]
  /** Total des documents correspondant aux filtres (indépendant du curseur). */
  total: number
  hasMore: boolean
  /** Curseur à passer pour la page suivante (« Voir la suite »). */
  nextCursor: string | null
}

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────
function paroisseRef(p: number | Paroisse | null | undefined): ContenuParoisseRef | null {
  if (!p || typeof p !== 'object') return null
  return { slug: p.slug, nom: p.nomCourt ?? p.nom }
}

function refs(...values: (number | Paroisse | null | undefined)[]): ContenuParoisseRef[] {
  return values.map((v) => paroisseRef(v)).filter((r): r is ContenuParoisseRef => r !== null)
}

/** Types ré-ouvrables dans le composer /c/publier (édition in-app). */
const COMPOSER_EDIT_TYPES: ContenuType[] = [
  'annonce',
  'evenement',
  'vie-paroisse',
  'mission',
  'groupe',
  'homelie',
]

function adminHref(type: ContenuType, id: number): string {
  // Édition in-app : le composer ré-ouvre le document (?type=…&edit=…).
  if (COMPOSER_EDIT_TYPES.includes(type)) {
    return `/c/publier?type=${type}&edit=${String(id)}`
  }
  return `/admin/collections/${TYPE_CONFIG[type].collection}/${String(id)}`
}

const STAFF_MODERATION_ROLES = ['super-admin', 'pretre', 'moderateur']

function canSeeModeration(user: Utilisateur | null): boolean {
  // Mode démo (dev) : pas d'access control, le champ est lisible.
  if (!user) return true
  return STAFF_MODERATION_ROLES.includes(user.role)
}

/**
 * Contrainte de statut par type. `null` = la collection ne participe pas
 * à ce filtre (ex. les homélies n'ont pas de brouillon), `undefined` = pas
 * de contrainte.
 */
function statutWhere(
  type: ContenuType,
  statut: StatutFilter,
  moderationVisible: boolean,
): Where | null | undefined {
  if (statut === 'tous') return undefined
  // Programmation de publication : seuls annonces et événements la portent.
  if (statut === 'scheduled') {
    if (type === 'annonce' || type === 'evenement') return { statut: { equals: 'scheduled' } }
    return null
  }

  switch (type) {
    case 'annonce':
      if (statut === 'draft') return { statut: { equals: 'draft' } }
      if (statut === 'review') return { statut: { equals: 'review' } }
      if (statut === 'published') return { statut: { equals: 'published' } }
      // Refusé = retour en brouillon avec commentaire de modération.
      // Le champ n'est pas requêtable par un contributeur (field access).
      if (!moderationVisible) return null
      return {
        and: [{ statut: { equals: 'draft' } }, { commentaireModeration: { exists: true } }],
      }
    case 'evenement':
      if (statut === 'draft') return { statut: { equals: 'draft' } }
      if (statut === 'published') return { statut: { equals: 'published' } }
      return null
    case 'homelie':
      // Une homélie est publiée dès sa création (pas de workflow).
      return statut === 'published' ? undefined : null
    case 'vie-paroisse':
    case 'groupe':
      if (statut === 'draft') return { statut: { equals: 'draft' } }
      if (statut === 'published') return { statut: { equals: 'published' } }
      return null
    case 'mission':
      // Ouverte/pourvue = visibles côté paroissien.
      if (statut === 'published') return { statut: { in: ['ouverte', 'pourvue'] } }
      return null
  }
}

const SEARCH_FIELD: Record<ContenuType, string> = {
  annonce: 'titre',
  evenement: 'titre',
  homelie: 'titre',
  'vie-paroisse': 'nomPrincipal',
  mission: 'titre',
  groupe: 'nom',
}

// ─────────────────────────────────────────────────────────────
// Normalisation des statuts métier → StatusChip
// ─────────────────────────────────────────────────────────────
function annonceStatus(d: Annonce): Status {
  if (d.statut === 'review') return 'pending'
  if (d.statut === 'draft') return d.commentaireModeration ? 'rejected' : 'draft'
  if (d.statut === 'scheduled') return 'scheduled'
  if (d.statut === 'archived') return 'archived'
  return 'published'
}

function evenementStatus(d: Evenement): Status {
  if (d.statut === 'draft') return 'draft'
  if (d.statut === 'scheduled') return 'scheduled'
  if (d.statut === 'annule') return 'archived'
  return 'published'
}

function missionStatus(d: Mission): Status {
  if (d.statut === 'ouverte' || d.statut === 'pourvue') return 'published'
  return 'archived'
}

const VP_LABEL: Record<VieParoisse['type'], string> = {
  deces: 'Décès',
  mariage: 'Mariage',
  bapteme: 'Baptême',
}

const VP_ICON: Record<VieParoisse['type'], ContenuItem['icon']> = {
  deces: 'cross',
  mariage: 'rings',
  bapteme: 'water',
}

// ─────────────────────────────────────────────────────────────
// Fetch par collection
// ─────────────────────────────────────────────────────────────
interface PartialResult {
  items: ContenuItem[]
  /** Total correspondant aux filtres, sans le curseur. */
  total: number
  /** Documents restants après le curseur (= total si pas de curseur). */
  remaining: number
}

const EMPTY: PartialResult = { items: [], total: 0, remaining: 0 }

async function fetchOne(
  payload: Payload,
  type: ContenuType,
  opts: FetchContenuOptions,
): Promise<PartialResult> {
  const sWhere = statutWhere(type, opts.statut, canSeeModeration(opts.user))
  if (sWhere === null) return EMPTY

  const clauses: Where[] = []
  if (sWhere) clauses.push(sWhere)
  if (opts.q) clauses.push({ [SEARCH_FIELD[type]]: { like: opts.q } })
  const baseWhere: Where | undefined = clauses.length > 0 ? { and: clauses } : undefined

  const cursorClauses: Where[] = opts.cursor
    ? [...clauses, { updatedAt: { less_than: opts.cursor } }]
    : clauses
  const where: Where | undefined = cursorClauses.length > 0 ? { and: cursorClauses } : undefined

  const common = {
    where,
    sort: '-updatedAt',
    limit: CONTENU_PAGE_SIZE,
    depth: 1,
    user: opts.user ?? undefined,
    overrideAccess: opts.user === null,
  }

  // Total hors curseur (en-tête « N publications » stable de page en page).
  // Sans curseur, `totalDocs` du find suffit — pas de requête supplémentaire.
  const totalPromise: Promise<number> | null = opts.cursor
    ? payload
        .count({
          collection: TYPE_CONFIG[type].collection,
          where: baseWhere,
          user: opts.user ?? undefined,
          overrideAccess: opts.user === null,
        })
        .then((r) => r.totalDocs)
    : null

  const withTotal = async (partial: {
    remaining: number
    items: ContenuItem[]
  }): Promise<PartialResult> => ({
    items: partial.items,
    remaining: partial.remaining,
    total: totalPromise ? await totalPromise : partial.remaining,
  })

  switch (type) {
    case 'annonce': {
      const r = await payload.find({ collection: 'annonces', ...common })
      return withTotal({
        remaining: r.totalDocs,
        items: r.docs.map((d) => {
          const status = annonceStatus(d)
          return {
            id: d.id,
            type,
            titre: d.titre,
            status,
            updatedAt: d.updatedAt,
            paroisses: refs(d.paroisse),
            byline: typeof d.auteur === 'object' && d.auteur !== null ? d.auteur.nom : undefined,
            note: status === 'rejected' ? (d.commentaireModeration ?? undefined) : undefined,
            scheduledAt:
              status === 'scheduled' ? (d.datePublicationProgrammee ?? undefined) : undefined,
            icon: TYPE_CONFIG.annonce.icon,
            href: adminHref(type, d.id),
          }
        }),
      })
    }
    case 'evenement': {
      const r = await payload.find({ collection: 'evenements', ...common })
      return withTotal({
        remaining: r.totalDocs,
        items: r.docs.map((d) => ({
          id: d.id,
          type,
          titre: d.titre,
          status: evenementStatus(d),
          updatedAt: d.updatedAt,
          paroisses: refs(...d.paroisses),
          byline: d.lieu ?? undefined,
          scheduledAt:
            d.statut === 'scheduled' ? (d.datePublicationProgrammee ?? undefined) : undefined,
          icon: TYPE_CONFIG.evenement.icon,
          href: adminHref(type, d.id),
        })),
      })
    }
    case 'homelie': {
      const r = await payload.find({ collection: 'homelies', ...common })
      const audioLabel = (s: string | null | undefined): string => {
        if (s === 'pending' || s === 'processing') return ' · Audio en préparation'
        if (s === 'error') return ' · Audio en échec'
        if (s === 'done') return ' · Audio prêt'
        return ''
      }
      return withTotal({
        remaining: r.totalDocs,
        items: r.docs.map((d) => ({
          id: d.id,
          type,
          titre: d.titre,
          status: 'published',
          updatedAt: d.updatedAt,
          paroisses: refs(d.paroisse),
          byline: `${d.pretre}${audioLabel(d.audioStatus)}`,
          icon: TYPE_CONFIG.homelie.icon,
          href: adminHref(type, d.id),
        })),
      })
    }
    case 'vie-paroisse': {
      const r = await payload.find({ collection: 'vie-paroisse', ...common })
      return withTotal({
        remaining: r.totalDocs,
        items: r.docs.map((d) => {
          const couple =
            d.type === 'mariage' && d.nomSecondaire
              ? `${d.nomPrincipal} & ${d.nomSecondaire}`
              : d.nomPrincipal
          return {
            id: d.id,
            type,
            titre: `${VP_LABEL[d.type]} · ${couple}`,
            status: d.statut === 'published' ? 'published' : 'draft',
            updatedAt: d.updatedAt,
            paroisses: refs(d.paroisse),
            icon: VP_ICON[d.type],
            href: adminHref(type, d.id),
          }
        }),
      })
    }
    case 'mission': {
      const r = await payload.find({ collection: 'missions', ...common })
      return withTotal({
        remaining: r.totalDocs,
        items: r.docs.map((d) => ({
          id: d.id,
          type,
          titre: d.titre,
          status: missionStatus(d),
          updatedAt: d.updatedAt,
          paroisses: refs(d.paroisse),
          byline: d.urgence === 'urgente' ? 'Urgente' : undefined,
          icon: TYPE_CONFIG.mission.icon,
          href: adminHref(type, d.id),
        })),
      })
    }
    case 'groupe': {
      const r = await payload.find({ collection: 'groupes', ...common })
      return withTotal({
        remaining: r.totalDocs,
        items: r.docs.map((d: Groupe) => ({
          id: d.id,
          type,
          titre: d.nom,
          status: d.statut === 'published' ? 'published' : 'draft',
          updatedAt: d.updatedAt,
          paroisses: refs(d.paroisse),
          byline: d.responsable.nom,
          icon: TYPE_CONFIG.groupe.icon,
          href: adminHref(type, d.id),
        })),
      })
    }
  }
}

// ─────────────────────────────────────────────────────────────
// Fetch principal
// ─────────────────────────────────────────────────────────────
export async function fetchContenu(opts: FetchContenuOptions): Promise<ContenuResult> {
  const types: ContenuType[] = opts.type === 'tous' ? CONTENU_TYPES : [opts.type]

  const payload = await getPayload({ config })
  const results = await Promise.all(
    types.map(async (t) => {
      try {
        return await fetchOne(payload, t, opts)
      } catch (err) {
        // Une collection en erreur (access, drift) ne casse pas la bibliothèque.
        payload.logger.warn({ err, type: t }, '[contenu] fetch partiel en échec')
        return EMPTY
      }
    }),
  )

  const merged = results
    .flatMap((r) => r.items)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const total = results.reduce((sum, r) => sum + r.total, 0)
  const remaining = results.reduce((sum, r) => sum + r.remaining, 0)
  const items = merged.slice(0, CONTENU_PAGE_SIZE)

  const hasMore = remaining > items.length
  const last = items.at(-1)
  return {
    items,
    total,
    hasMore,
    nextCursor: hasMore && last ? last.updatedAt : null,
  }
}
