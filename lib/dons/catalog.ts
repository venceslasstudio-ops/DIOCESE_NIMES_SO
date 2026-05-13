/**
 * Catalogue des canaux de donation — Ensemble Nîmes Sud-Ouest.
 *
 * Ce catalogue est une constante TypeScript figée. Pour modifier :
 *   1. Éditer ce fichier.
 *   2. Incrémenter CATALOG_VERSION.
 *   3. Mettre à jour docs/architecture/donations.md si la structure change.
 *
 * Politique éditoriale :
 * - Ton sobre, jamais agressif. Pas de "Donnez maintenant !".
 * - Transparence totale sur la déductibilité et les frais.
 * - Reconnaissance que certains ne peuvent pas donner — pas de stigma.
 */

import type { DonationChannel } from './schema'

export const CATALOG_VERSION = '1.0' as const

export const DONATION_CHANNELS: DonationChannel[] = [
  {
    slug: 'denier',
    titre: 'Denier de l’Église',
    sousTitre: 'Soutien régulier au diocèse et aux prêtres',
    icone: 'wallet',
    resume:
      'Le denier est l’offrande annuelle des catholiques pour soutenir la vie et la mission de l’Église locale. Il finance le salaire des prêtres, l’entretien des églises et les actions pastorales.',
    montantSuggere: '8 € / mois',
    redirection: {
      label: 'Faire un don au denier',
      url: 'https://donnons-gard-catholique.fr',
      openInNewTab: true,
      rel: 'noopener noreferrer',
    },
    deductionFiscale: {
      eligible: true,
      pourcentage: 66,
      texte: '66 % déductible des impôts',
    },
    transparence: '100 % de votre don au denier soutient les prêtres et la mission diocésaine',
    contact: 'secretariat@diocese-nimes.fr',
  },
  {
    slug: 'quete-en-ligne',
    titre: 'Quête en ligne',
    sousTitre: 'L’offrande dominicale dématérialisée',
    icone: 'heart',
    resume:
      'Vous ne pouvez pas être présent à la messe ? Vous pouvez faire votre offrande dominicale en ligne. C’est un geste libre, sans obligation.',
    redirection: {
      label: 'Faire une offrande',
      url: 'https://donnons-gard-catholique.fr',
      openInNewTab: true,
      rel: 'noopener noreferrer',
    },
    deductionFiscale: {
      eligible: false,
      pourcentage: 0,
      texte: 'Non déductible (offrande libre)',
    },
    transparence: 'Aucun frais bancaire prélevé sur les dons en ligne via le diocèse',
    contact: 'secretariat@diocese-nimes.fr',
  },
  {
    slug: 'mission-paroissiale',
    titre: 'Mission paroissiale',
    sousTitre: 'Soutenez une mission concrète dans nos paroisses',
    icone: 'mission',
    resume:
      'Catéchèse, chantier de restauration, groupe de jeunes, action caritative… Chaque paroisse porte des missions spécifiques que vous pouvez soutenir.',
    redirection: {
      label: 'Voir les missions actives',
      url: 'https://nimes-catholique.fr',
      openInNewTab: true,
      rel: 'noopener noreferrer',
    },
    deductionFiscale: {
      eligible: true,
      pourcentage: 66,
      texte: '66 % déductible si reçu fiscal émis',
    },
    transparence: 'Votre don est affecté à la mission que vous choisissez',
    paroisseSpecifique: true,
  },
  {
    slug: 'urgence-caritative',
    titre: 'Urgence caritative',
    sousTitre: 'Soutien immédiat à une famille en difficulté',
    icone: 'sos',
    resume:
      'Parfois une famille de la paroisse traverse une épreuve financière brutale. Ce fonds permet un soutien rapide et discret.',
    redirection: {
      label: 'Contacter la paroisse',
      url: 'https://nimes-catholique.fr',
      openInNewTab: true,
      rel: 'noopener noreferrer',
    },
    deductionFiscale: {
      eligible: true,
      pourcentage: 66,
      texte: '66 % déductible (fonds dédié)',
    },
    transparence: '100 % reversé à la famille soutenue, aucun frais intermédiaire',
    contact: 'secretariat@diocese-nimes.fr',
    paroisseSpecifique: true,
  },
  {
    slug: 'soutien-pretre',
    titre: 'Soutien aux prêtres',
    sousTitre: 'Offrande de messe ou casuel',
    icone: 'church',
    resume:
      'Les offrandes de messe soutiennent directement le prêtre qui la célèbre. C’est une tradition ancienne et un geste de gratitude. Contactez directement votre prêtre.',
    redirection: {
      label: 'En savoir plus',
      url: 'https://eglise.catholique.fr',
      openInNewTab: true,
      rel: 'noopener noreferrer',
    },
    deductionFiscale: {
      eligible: false,
      pourcentage: 0,
      texte: 'Non déductible (offrande directe)',
    },
    transparence: 'Votre offrande est remise directement au prêtre célébrant',
    contact: 'secretariat@diocese-nimes.fr',
  },
  {
    slug: 'legs-donation',
    titre: 'Legs et donations',
    sousTitre: 'Transmettre une part de votre héritage à l’Église',
    icone: 'will',
    resume:
      'Vous envisagez de léguer un bien à l’Église ou au diocèse ? Notre équipe vous accompagne dans les démarches notariales, en toute confidentialité.',
    redirection: {
      label: 'Contacter le diocèse',
      url: 'https://nimes-catholique.fr',
      openInNewTab: true,
      rel: 'noopener noreferrer',
    },
    deductionFiscale: {
      eligible: true,
      pourcentage: 66,
      texte: '66 % déductible selon les conditions notariales',
    },
    transparence: 'Transmission encadrée par un notaire, 100 % transparente',
    contact: 'secretariat@diocese-nimes.fr',
  },
]
