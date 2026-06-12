/**
 * Bibliothèque unifiée de contenu (/c/contenu) — configuration partagée.
 *
 * Mapping type → collection Payload, libellés FR, icônes et tuiles pastel
 * (DESIGN.md B0), normalisation des statuts métier hétérogènes vers les
 * 6 états du StatusChip du socle v3.
 */
import type { IconName } from '@/components/contributeur/icons'
import type { ParishSlug, Status } from '@/components/contributeur/primitives'

// ─────────────────────────────────────────────────────────────
// Types de contenu
// ─────────────────────────────────────────────────────────────
export type ContenuType =
  | 'annonce'
  | 'evenement'
  | 'homelie'
  | 'vie-paroisse'
  | 'mission'
  | 'groupe'

export const CONTENU_TYPES: ContenuType[] = [
  'annonce',
  'evenement',
  'homelie',
  'vie-paroisse',
  'mission',
  'groupe',
]

export type ContenuCollection =
  | 'annonces'
  | 'evenements'
  | 'homelies'
  | 'vie-paroisse'
  | 'missions'
  | 'groupes'

export interface ContenuTypeConfig {
  collection: ContenuCollection
  /** Libellé pluriel pour la chip de filtre. */
  label: string
  /** Libellé singulier (empty states, microcopy). */
  singulier: string
  /** Article + singulier ("une annonce", "un événement"). */
  unSingulier: string
  icon: IconName
  tileBg: string
  tileColor: string
}

export const TYPE_CONFIG: Record<ContenuType, ContenuTypeConfig> = {
  annonce: {
    collection: 'annonces',
    label: 'Annonces',
    singulier: 'annonce',
    unSingulier: 'une annonce',
    icon: 'mega',
    tileBg: 'var(--pastel-amber)',
    tileColor: 'var(--c-tertiary)',
  },
  evenement: {
    collection: 'evenements',
    label: 'Événements',
    singulier: 'événement',
    unSingulier: 'un événement',
    icon: 'calendar',
    tileBg: 'var(--pastel-blue)',
    tileColor: 'var(--p-nde)',
  },
  homelie: {
    collection: 'homelies',
    label: 'Homélies',
    singulier: 'homélie',
    unSingulier: 'une homélie',
    icon: 'mic',
    tileBg: 'var(--pastel-rose)',
    tileColor: 'var(--lit-rose)',
  },
  'vie-paroisse': {
    collection: 'vie-paroisse',
    label: 'Vie de paroisse',
    singulier: 'événement de vie',
    unSingulier: 'un événement de vie',
    icon: 'church',
    tileBg: 'var(--pastel-rose)',
    tileColor: 'var(--p-caissargues)',
  },
  mission: {
    collection: 'missions',
    label: 'Missions',
    singulier: 'mission',
    unSingulier: 'une mission',
    icon: 'handHeart',
    tileBg: 'var(--pastel-amber)',
    tileColor: 'var(--c-or-deep)',
  },
  groupe: {
    collection: 'groupes',
    label: 'Groupes',
    singulier: 'groupe',
    unSingulier: 'un groupe',
    icon: 'people',
    tileBg: 'var(--pastel-blue)',
    tileColor: 'var(--c-primary)',
  },
}

export function isContenuType(value: string): value is ContenuType {
  return (CONTENU_TYPES as string[]).includes(value)
}

// ─────────────────────────────────────────────────────────────
// Filtres de statut
// ─────────────────────────────────────────────────────────────
export type StatutFilter = 'tous' | 'draft' | 'review' | 'published' | 'scheduled' | 'rejected'

export const STATUT_FILTERS: { value: StatutFilter; label: string }[] = [
  { value: 'tous', label: 'Tous statuts' },
  { value: 'draft', label: 'Brouillons' },
  { value: 'review', label: 'En révision' },
  { value: 'published', label: 'Publiés' },
  { value: 'scheduled', label: 'Programmés' },
  { value: 'rejected', label: 'Refusés' },
]

export function isStatutFilter(value: string): value is StatutFilter {
  return STATUT_FILTERS.some((s) => s.value === value)
}

// ─────────────────────────────────────────────────────────────
// Item normalisé
// ─────────────────────────────────────────────────────────────
export interface ContenuParoisseRef {
  slug: string
  nom: string
}

export interface ContenuItem {
  id: number
  type: ContenuType
  titre: string
  status: Status
  updatedAt: string
  paroisses: ContenuParoisseRef[]
  /** Auteur ou prêtre, si disponible. */
  byline?: string
  /** Commentaire de modération (contenus refusés). */
  note?: string
  /** Date de publication programmée (contenus `scheduled`). */
  scheduledAt?: string
  /** Icône spécifique au document (ex. baptême/mariage/décès). */
  icon: IconName
  /** Destination au tap : page détail in-app si elle existe, sinon admin. */
  href: string
}

// ─────────────────────────────────────────────────────────────
// Paroisses : slug réel → slug du ParishChip du socle
// ─────────────────────────────────────────────────────────────
const PARISH_CHIP_MAP: Record<string, ParishSlug> = {
  bethleem: 'bethleem',
  'notre-dame-des-enfants': 'nde-short',
  caissargues: 'caissargues',
  'saint-pierre': 'stpierre',
  'saint-cesaire': 'stcesaire',
}

export function parishChipSlug(slug: string): ParishSlug | null {
  return PARISH_CHIP_MAP[slug] ?? null
}

// ─────────────────────────────────────────────────────────────
// Construction d'URL (filtres = navigation server-side)
// ─────────────────────────────────────────────────────────────
export interface ContenuHrefParams {
  type?: string
  statut?: string
  q?: string
  /** Curseur de pagination : `updatedAt` ISO du dernier item affiché. */
  cursor?: string
  /** Mode démo dev uniquement : conserve ?role= dans la navigation. */
  role?: string
}

export function buildContenuHref(params: ContenuHrefParams): string {
  const sp = new URLSearchParams()
  if (params.type && params.type !== 'tous') sp.set('type', params.type)
  if (params.statut && params.statut !== 'tous') sp.set('statut', params.statut)
  if (params.q) sp.set('q', params.q)
  if (params.cursor) sp.set('cursor', params.cursor)
  if (params.role) sp.set('role', params.role)
  const qs = sp.toString()
  return qs ? `/c/contenu?${qs}` : '/c/contenu'
}
