// Configuration partagée du composer unifié /c/publier.
// Source de vérité : collections/*.ts (champs requis, options, access control).

import type { IconName } from '@/components/contributeur/icons'
import type { ParishSlug, Role } from '@/components/contributeur/primitives'

export const TYPES_CONTENU = [
  'annonce',
  'evenement',
  'homelie',
  'vie-paroisse',
  'mission',
  'groupe',
] as const

export type TypeContenu = (typeof TYPES_CONTENU)[number]

export interface ParoisseLite {
  id: number
  slug: string
  nom: string
  nomCourt?: string | null
}

export interface Option {
  value: string
  label: string
}

interface TypeMeta {
  label: string
  /** Titre du composer (« Nouvelle annonce »…) */
  composerTitle: string
  /** Titre du composer en mode édition (« Modifier l'annonce »…) */
  editTitle: string
  description: string
  icon: IconName
  /** Rôles UI autorisés à créer — reflet des access `create` des collections. */
  roles: Role[]
  /** Le contributeur passe par une relecture avant publication. */
  reviewPourContributeur: boolean
}

// Access réels (lib/payload/access-*.ts) :
// annonces.create  → verifie/pretre/super OU contributeur
// evenements.create → super-admin, pretre, contributeur
// homelies.create  → super-admin, pretre, contributeur
// vie-paroisse.create → super-admin, pretre, contributeur (avec paroisses)
// missions.create  → super-admin, pretre, contributeur
// groupes.create   → super-admin, pretre UNIQUEMENT
// moderateur : ne crée aucun de ces contenus.
export const TYPE_META: Record<TypeContenu, TypeMeta> = {
  annonce: {
    label: 'Annonce',
    composerTitle: 'Nouvelle annonce',
    editTitle: 'Modifier l’annonce',
    description: 'Une information à partager au fil de la paroisse',
    icon: 'mega',
    roles: ['pretre', 'contributeur', 'super'],
    reviewPourContributeur: true,
  },
  evenement: {
    label: 'Événement',
    composerTitle: 'Nouvel événement',
    editTitle: 'Modifier l’événement',
    description: 'Messe, réunion, concert… avec date et lieu',
    icon: 'calendar',
    roles: ['pretre', 'contributeur', 'super'],
    reviewPourContributeur: true,
  },
  homelie: {
    label: 'Homélie',
    composerTitle: 'Nouvelle homélie',
    editTitle: 'Modifier l’homélie',
    description: 'Votre texte, mis en ligne et lu à voix haute automatiquement',
    icon: 'mic',
    roles: ['pretre', 'contributeur', 'super'],
    reviewPourContributeur: false,
  },
  'vie-paroisse': {
    label: 'Vie de paroisse',
    composerTitle: 'Vie de paroisse',
    editTitle: 'Modifier la publication',
    description: 'Baptême, mariage ou décès dans la communauté',
    icon: 'church',
    roles: ['pretre', 'contributeur', 'super'],
    reviewPourContributeur: true,
  },
  mission: {
    label: 'Mission',
    composerTitle: 'Nouvelle mission',
    editTitle: 'Modifier la mission',
    description: 'Un appel aux bénévoles, ponctuel ou régulier',
    icon: 'handHeart',
    roles: ['pretre', 'contributeur', 'super'],
    reviewPourContributeur: false,
  },
  groupe: {
    label: 'Groupe',
    composerTitle: 'Nouveau groupe',
    editTitle: 'Modifier le groupe',
    description: "Un mouvement ou une équipe dans l'annuaire",
    icon: 'people',
    roles: ['pretre', 'super'],
    reviewPourContributeur: false,
  },
}

export const typesPourRole = (role: Role): TypeContenu[] =>
  TYPES_CONTENU.filter((t) => TYPE_META[t].roles.includes(role))

// ── Options de select (alignées sur collections/*.ts) ─────────
export const CATEGORIES_ANNONCE: Option[] = [
  { value: 'annonce', label: 'Annonce' },
  { value: 'evenement', label: 'Événement' },
  { value: 'besoin', label: "Besoin d'aide" },
  { value: 'offre', label: 'Offre de service' },
  { value: 'urgence', label: 'Urgence' },
]

export const CATEGORIES_EVENEMENT: Option[] = [
  { value: 'messe', label: 'Messe' },
  { value: 'messe-speciale', label: 'Messe spéciale' },
  { value: 'annulation-messe', label: 'Annulation messe' },
  { value: 'catechese', label: 'Catéchèse' },
  { value: 'reunion', label: 'Réunion' },
  { value: 'kermesse', label: 'Kermesse' },
  { value: 'pelerinage', label: 'Pèlerinage' },
  { value: 'concert', label: 'Concert' },
  { value: 'formation', label: 'Formation' },
  { value: 'adoration', label: 'Adoration' },
  { value: 'autre', label: 'Autre' },
]

// Récurrence (K9) : champ de pilotage du composer — le serveur crée une
// série de documents, ce n'est pas un champ de la collection evenements.
export const RECURRENCE_EVENEMENT: Option[] = [
  { value: 'none', label: 'Une seule fois' },
  { value: 'weekly', label: 'Chaque semaine' },
  { value: 'monthly', label: 'Chaque mois' },
]

export const TYPES_VIE_PAROISSE: Option[] = [
  { value: 'bapteme', label: 'Baptême' },
  { value: 'mariage', label: 'Mariage' },
  { value: 'deces', label: 'Décès' },
]

export const CATEGORIES_MISSION: Option[] = [
  { value: 'eucharistie-malades', label: 'Eucharistie malades' },
  { value: 'nettoyage', label: 'Nettoyage' },
  { value: 'accueil', label: 'Accueil' },
  { value: 'animation-liturgique', label: 'Animation liturgique' },
  { value: 'jardinage', label: 'Jardinage' },
  { value: 'aide-administrative', label: 'Aide administrative' },
  { value: 'transport', label: 'Transport' },
  { value: 'animation-enfants', label: 'Animation enfants' },
  { value: 'kermesse', label: 'Kermesse' },
  { value: 'informatique', label: 'Informatique' },
  { value: 'autre', label: 'Autre' },
]

export const URGENCES_MISSION: Option[] = [
  { value: 'normale', label: 'Normale' },
  { value: 'urgente', label: 'Urgente' },
]

export const CATEGORIES_GROUPE: Option[] = [
  { value: 'chorale', label: 'Chorale' },
  { value: 'catechese', label: 'Catéchèse' },
  { value: 'scouts', label: 'Scouts' },
  { value: 'eap', label: 'EAP' },
  { value: 'equipes-notre-dame', label: 'Équipes Notre-Dame' },
  { value: 'saint-vincent', label: 'Saint-Vincent-de-Paul' },
  { value: 'jeunes', label: 'Jeunes' },
  { value: 'seniors', label: 'Seniors' },
  { value: 'service', label: 'Service' },
  { value: 'liturgie', label: 'Liturgie' },
  { value: 'autre', label: 'Autre' },
]

export const labelOf = (options: Option[], value: string | undefined): string | undefined =>
  options.find((o) => o.value === value)?.label

// ── Paroisses : slug réel → slug du ParishChip des primitives ──
const CHIP_SLUGS: Record<string, ParishSlug> = {
  bethleem: 'bethleem',
  'notre-dame-des-enfants': 'nde',
  caissargues: 'caissargues',
  'saint-pierre': 'stpierre',
  'saint-cesaire': 'stcesaire',
}

export const chipSlugFor = (realSlug: string): ParishSlug | null => CHIP_SLUGS[realSlug] ?? null

// ── Dates ──────────────────────────────────────────────────────
/** « vendredi 12 juin » ou « vendredi 12 juin à 18h30 » depuis un datetime-local. */
export function formatDateFr(value: string, withTime: boolean): string {
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  const date = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(d)
  if (!withTime) return date
  const h = d.getHours()
  const m = d.getMinutes()
  return `${date} à ${String(h)}h${m > 0 ? String(m).padStart(2, '0') : ''}`
}
