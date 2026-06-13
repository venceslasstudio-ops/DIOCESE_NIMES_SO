// Définitions de champs du composer, par type de contenu.
// Champs dans l'ordre d'importance — alignés sur les champs requis des collections.
// Photo : annonces, événements et vie-paroisse acceptent une image compressée
// côté client (PHOTO_CONFIG ci-dessous + photo-field.tsx). Reste à venir :
// audio (homélies) et documents/image (groupes).

import {
  CATEGORIES_ANNONCE,
  CATEGORIES_EVENEMENT,
  CATEGORIES_GROUPE,
  CATEGORIES_MISSION,
  RECURRENCE_EVENEMENT,
  TYPES_VIE_PAROISSE,
  URGENCES_MISSION,
  type Option,
  type TypeContenu,
} from './config'

export type FieldValue = string | string[] | boolean
export type FormValues = Record<string, FieldValue>

interface FieldBase {
  name: string
  label: string
  required?: boolean
  hint?: string
  /** Affichage conditionnel (ex. second·e marié·e si mariage). */
  showIf?: (values: FormValues) => boolean
}

export type FieldDef =
  | (FieldBase & {
      kind: 'text'
      placeholder?: string
      maxLength?: number
      inputMode?: 'url' | 'email' | 'tel' | 'numeric'
    })
  | (FieldBase & { kind: 'textarea'; placeholder?: string; rows?: number; maxLength?: number })
  | (FieldBase & { kind: 'chips'; options: Option[] })
  | (FieldBase & { kind: 'datetime' | 'date'; max?: string })
  | (FieldBase & { kind: 'number'; min?: number; placeholder?: string })
  | (FieldBase & { kind: 'paroisse'; multi?: boolean })
  | (FieldBase & { kind: 'toggle'; description?: string })

const CONTENU_PLACEHOLDER = 'Écrivez votre texte. Laissez une ligne vide entre deux paragraphes.'

export const FIELDS: Record<TypeContenu, FieldDef[]> = {
  annonce: [
    {
      kind: 'text',
      name: 'titre',
      label: 'Titre',
      required: true,
      maxLength: 120,
      placeholder: 'Ex. Veillée de prière vendredi soir',
    },
    {
      kind: 'textarea',
      name: 'contenu',
      label: 'Contenu',
      required: true,
      rows: 7,
      placeholder: CONTENU_PLACEHOLDER,
    },
    { kind: 'paroisse', name: 'paroisse', label: 'Paroisse', required: true },
    {
      kind: 'chips',
      name: 'categorie',
      label: 'Catégorie',
      required: true,
      options: CATEGORIES_ANNONCE,
    },
    {
      kind: 'datetime',
      name: 'dateExpiration',
      label: "Date d'expiration",
      hint: 'Optionnel',
    },
    {
      kind: 'text',
      name: 'lienExterne',
      label: 'Lien externe',
      hint: 'Optionnel',
      inputMode: 'url',
      placeholder: 'https://…',
    },
  ],

  evenement: [
    {
      kind: 'text',
      name: 'titre',
      label: 'Titre',
      required: true,
      maxLength: 120,
      placeholder: 'Ex. Concert de la chorale Sainte-Cécile',
    },
    { kind: 'datetime', name: 'dateDebut', label: 'Début', required: true },
    { kind: 'datetime', name: 'dateFin', label: 'Fin', hint: 'Optionnel' },
    {
      kind: 'chips',
      name: 'recurrence',
      label: 'Répétition',
      options: RECURRENCE_EVENEMENT,
      hint: 'Crée toute la série d’un coup (messe hebdomadaire, caté…)',
    },
    {
      kind: 'date',
      name: 'recurrenceFin',
      label: 'Répéter jusqu’au',
      required: true,
      showIf: (v) => v.recurrence === 'weekly' || v.recurrence === 'monthly',
    },
    {
      kind: 'paroisse',
      name: 'paroisses',
      label: 'Paroisses concernées',
      required: true,
      multi: true,
    },
    {
      kind: 'chips',
      name: 'categorie',
      label: 'Catégorie',
      required: true,
      options: CATEGORIES_EVENEMENT,
    },
    {
      kind: 'text',
      name: 'lieu',
      label: 'Lieu',
      hint: 'Optionnel',
      maxLength: 200,
      placeholder: 'Ex. Église Saint-Pierre, salle paroissiale…',
    },
    {
      kind: 'textarea',
      name: 'description',
      label: 'Description',
      hint: 'Optionnel',
      rows: 5,
      placeholder: CONTENU_PLACEHOLDER,
    },
  ],

  // Flux texte→TTS : le texte est la source, l'audio est généré
  // automatiquement par synthèse vocale après publication (cron).
  homelie: [
    {
      kind: 'text',
      name: 'titre',
      label: 'Titre',
      required: true,
      maxLength: 120,
      placeholder: 'Ex. « Venez et voyez » — 2e dimanche de Pâques',
    },
    {
      kind: 'textarea',
      name: 'texte',
      label: 'Texte de l’homélie',
      required: true,
      rows: 14,
      placeholder:
        'Collez ou écrivez le texte de votre homélie. La voix de lecture sera générée automatiquement — la ponctuation guide les pauses et l’intonation.',
    },
    {
      kind: 'text',
      name: 'pretre',
      label: 'Prêtre',
      required: true,
      placeholder: 'Ex. Père Olivier Martin',
    },
    { kind: 'paroisse', name: 'paroisse', label: 'Paroisse', required: true },
    { kind: 'date', name: 'date', label: 'Date de la messe', required: true },
  ],

  'vie-paroisse': [
    {
      kind: 'chips',
      name: 'type',
      label: "Type d'événement",
      required: true,
      options: TYPES_VIE_PAROISSE,
    },
    {
      kind: 'text',
      name: 'nomPrincipal',
      label: 'Nom',
      required: true,
      maxLength: 100,
      hint: 'Défunt·e, marié·e ou baptisé·e',
      placeholder: 'Ex. Marie Dupont',
    },
    {
      kind: 'text',
      name: 'nomSecondaire',
      label: 'Second·e marié·e',
      maxLength: 100,
      placeholder: 'Ex. Jean Martin',
      showIf: (v) => v.type === 'mariage',
    },
    {
      kind: 'date',
      name: 'dateEvenement',
      label: "Date de l'événement",
      required: true,
      max: new Date().toISOString().slice(0, 10),
    },
    { kind: 'paroisse', name: 'paroisse', label: 'Paroisse', required: true },
    {
      kind: 'textarea',
      name: 'description',
      label: 'Quelques mots',
      hint: 'Optionnel, 300 caractères recommandés',
      rows: 4,
      placeholder: 'Un mot pour la famille, un souvenir, une intention…',
    },
    {
      kind: 'toggle',
      name: 'consentementPublication',
      label: 'Accord de la famille pour la publication',
      description: 'Sans accord, seuls le prénom et l’initiale du nom seront affichés.',
    },
  ],

  mission: [
    {
      kind: 'text',
      name: 'titre',
      label: 'Titre',
      required: true,
      maxLength: 100,
      placeholder: 'Ex. Fleurir l’église pour la Pentecôte',
    },
    {
      kind: 'textarea',
      name: 'description',
      label: 'Description',
      hint: 'Optionnel',
      rows: 5,
      placeholder: 'Décrivez la mission, le temps demandé, le matériel fourni…',
    },
    { kind: 'paroisse', name: 'paroisse', label: 'Paroisse', required: true },
    {
      kind: 'chips',
      name: 'categoriemission',
      label: 'Catégorie',
      required: true,
      options: CATEGORIES_MISSION,
    },
    { kind: 'chips', name: 'urgence', label: 'Urgence', options: URGENCES_MISSION },
    { kind: 'datetime', name: 'dateDebut', label: 'Début', hint: 'Si mission ponctuelle' },
    { kind: 'datetime', name: 'dateFin', label: 'Fin', hint: 'Optionnel' },
    {
      kind: 'number',
      name: 'nbVolontairesMin',
      label: 'Volontaires nécessaires',
      hint: 'Optionnel',
      min: 1,
      placeholder: 'Ex. 3',
    },
    {
      kind: 'number',
      name: 'nbVolontairesMax',
      label: 'Volontaires maximum',
      hint: 'Optionnel',
      min: 1,
      placeholder: 'Ex. 8',
    },
  ],

  groupe: [
    {
      kind: 'text',
      name: 'nom',
      label: 'Nom du groupe',
      required: true,
      maxLength: 100,
      placeholder: 'Ex. Chorale Sainte-Cécile',
    },
    {
      kind: 'chips',
      name: 'categorieGroupe',
      label: 'Catégorie',
      required: true,
      options: CATEGORIES_GROUPE,
    },
    { kind: 'paroisse', name: 'paroisse', label: 'Paroisse', required: true },
    {
      kind: 'textarea',
      name: 'description',
      label: 'Description',
      hint: 'Optionnel',
      rows: 5,
      placeholder: 'Présentez le groupe, ses rendez-vous, à qui il s’adresse…',
    },
    {
      kind: 'text',
      name: 'responsableNom',
      label: 'Responsable',
      required: true,
      placeholder: 'Ex. Claire Roman',
    },
    {
      kind: 'text',
      name: 'responsableEmail',
      label: 'Email du responsable',
      hint: 'Optionnel',
      inputMode: 'email',
      placeholder: 'contact@exemple.fr',
    },
    {
      kind: 'text',
      name: 'responsableTelephone',
      label: 'Téléphone du responsable',
      hint: 'Optionnel',
      inputMode: 'tel',
      placeholder: '+33 6 12 34 56 78',
    },
  ],
}

/** Types acceptant une photo + champ relation cible dans la collection. */
export interface PhotoConfig {
  /** Nom du champ relation medias dans la collection Payload. */
  fieldName: 'photo' | 'image'
  label: string
  /** Catégorie du média créé dans la collection medias. */
  category: 'image-annonce' | 'image-evenement' | 'photo-vie-paroisse'
}

export const PHOTO_CONFIG: Partial<Record<TypeContenu, PhotoConfig>> = {
  annonce: { fieldName: 'photo', label: 'Photo', category: 'image-annonce' },
  evenement: { fieldName: 'image', label: 'Image', category: 'image-evenement' },
  'vie-paroisse': { fieldName: 'photo', label: 'Photo', category: 'photo-vie-paroisse' },
}

/** Valeurs initiales par type (chips pré-sélectionnés raisonnables). */
export const DEFAULTS: Partial<Record<TypeContenu, FormValues>> = {
  annonce: { categorie: 'annonce' },
  evenement: { recurrence: 'none' },
  mission: { urgence: 'normale' },
  'vie-paroisse': { consentementPublication: true },
}
