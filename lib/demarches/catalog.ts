/**
 * Catalogue des démarches catholiques proposées par l'ensemble Nîmes Sud-Ouest.
 *
 * Ce catalogue est une constante TypeScript figée. Pour modifier le contenu :
 *   1. Éditer ce fichier.
 *   2. Incrémenter DEMARCHES_VERSION.
 *   3. Mettre à jour `docs/architecture/demarches.md` si la structure change.
 *
 * Justification (cf. ADR-036) : 8 entrées, contenu très stable, édition rare,
 * traçabilité git plus simple qu'une collection Payload.
 *
 * Politique éditoriale (cf. docs/architecture/demarches.md) :
 * - Vouvoiement chaleureux, ton accueillant.
 * - Pas de "vous devez" ni "il faut" — préférer "vous pouvez", "il est possible".
 * - Pas de jargon — expliquer le vocabulaire (confession = réconciliation).
 * - Offrande libre pour tous les sacrements : jamais de tarif fixe.
 *
 * i18n : structure mono-langue (fr). Pour ajouter l'anglais plus tard,
 * refactor en `{ fr: string; en: string }` sera nécessaire — pas dans ce sprint.
 */

import type { Demarche } from './schema'

export const DEMARCHES_VERSION = '1.0' as const

export const DEMARCHES: Demarche[] = [
  {
    slug: 'bapteme',
    titre: 'Baptême',
    sousTitre: "Demander le baptême d'un enfant, d'un adulte, ou pour soi-même",
    icone: 'water',
    categorie: 'sacrement',
    audience: ['enfant', 'adulte', 'famille'],
    urgence: 'standard',
    resume:
      "Le baptême est l'entrée dans la vie chrétienne. Vous pouvez le demander pour votre enfant, pour un adolescent ou pour vous-même. Une préparation simple vous accompagne pas à pas, à votre rythme.",
    prerequis: [
      "Pour un enfant : au moins l'un des parents doit en faire la demande",
      'Pour un adulte : aucun pré-requis, juste le désir de découvrir la foi',
      'Trouver si possible un parrain et une marraine baptisés (recommandé, pas obligatoire)',
    ],
    parcours: [
      {
        etape: 'Premier contact',
        description:
          'Vous nous écrivez ou vous appelez. Une personne vous répond et fixe un premier rendez-vous, sans engagement.',
      },
      {
        etape: "Rencontre avec un prêtre ou un membre de l'équipe",
        description:
          "Un temps d'écoute simple pour comprendre votre démarche et répondre à vos questions.",
      },
      {
        etape: 'Préparation',
        description:
          'Quelques rencontres (3 à 5) pour découvrir le sens du baptême. Pour les enfants, les parents sont invités à participer.',
      },
      {
        etape: 'Célébration',
        description:
          "Le baptême est célébré au cours d'une messe ou lors d'une célébration dédiée, selon votre préférence.",
      },
    ],
    quiContacter: 'pretre',
    delaiTypique: 'Prévoir 3 à 6 mois avant la date souhaitée',
    coutIndicatif: 'Offrande libre',
    documentsRequis: [
      'Acte de naissance de la personne à baptiser',
      "Livret de famille (pour un baptême d'enfant)",
      'Certificat de baptême des parrain et marraine (si baptisés)',
    ],
    liensComplementaires: [
      {
        label: 'Le baptême expliqué par le diocèse',
        url: 'https://nimes-catholique.fr',
        isExternal: true,
      },
    ],
    schemaFaq: [
      {
        question: 'À quel âge peut-on être baptisé ?',
        reponse:
          "À tout âge. On baptise des nouveau-nés, des enfants, des adolescents et des adultes. La préparation s'adapte à chaque âge.",
      },
      {
        question: 'Faut-il être marié religieusement pour faire baptiser son enfant ?',
        reponse:
          "Non. Le baptême d'un enfant ne dépend pas de la situation matrimoniale des parents. N'hésitez pas à en parler simplement avec le prêtre.",
      },
    ],
  },

  {
    slug: 'premiere-communion',
    titre: 'Première communion',
    sousTitre: "Inscrire votre enfant à la préparation pour recevoir l'eucharistie",
    icone: 'bread',
    categorie: 'sacrement',
    audience: ['enfant'],
    urgence: 'standard',
    resume:
      'La première communion est le moment où votre enfant reçoit pour la première fois le pain consacré, signe de la présence du Christ. Elle se prépare en lien avec la catéchèse de la paroisse.',
    prerequis: [
      'Être baptisé (le baptême peut se préparer en même temps si besoin)',
      'Suivre la catéchèse de la paroisse (généralement à partir du CE2)',
    ],
    parcours: [
      {
        etape: 'Inscription à la catéchèse',
        description:
          "Contactez la paroisse en début d'année scolaire (septembre) pour inscrire votre enfant.",
      },
      {
        etape: 'Catéchèse',
        description:
          'Rencontres régulières (souvent hebdomadaires ou bimensuelles) en petits groupes, animées par des catéchistes.',
      },
      {
        etape: 'Retraite ou journée de préparation',
        description:
          'Un temps fort de préparation rassemble les enfants quelques jours avant la célébration.',
      },
      {
        etape: 'Célébration',
        description:
          "La première communion est célébrée au cours d'une messe paroissiale, souvent en fin d'année scolaire.",
      },
    ],
    quiContacter: 'eap',
    delaiTypique: 'Inscription en septembre pour une célébration au printemps suivant',
    coutIndicatif: 'Participation libre aux frais de catéchèse',
    documentsRequis: [
      "Certificat de baptême de l'enfant",
      "Fiche d'inscription à la catéchèse (remise lors du premier contact)",
    ],
    liensComplementaires: [],
    schemaFaq: [
      {
        question: "Mon enfant n'est pas baptisé, peut-il quand même suivre la catéchèse ?",
        reponse:
          "Oui, totalement. Beaucoup d'enfants découvrent la foi par la catéchèse avant d'être baptisés. Le baptême peut se préparer dans la foulée.",
      },
    ],
  },

  {
    slug: 'profession-de-foi',
    titre: 'Profession de foi',
    sousTitre: "Un temps fort de l'adolescence pour redire personnellement la foi reçue au baptême",
    icone: 'flame',
    categorie: 'pastoral',
    audience: ['adolescent'],
    urgence: 'standard',
    resume:
      "La profession de foi (parfois appelée « communion solennelle ») est un cap important. Vers 11-12 ans, votre ado redit publiquement sa foi, entouré de ceux qui l'ont accompagné depuis le baptême.",
    prerequis: [
      'Être baptisé et avoir fait sa première communion',
      "Participer à l'aumônerie ou la catéchèse",
    ],
    parcours: [
      {
        etape: "Inscription à l'aumônerie",
        description:
          "L'aumônerie collège accompagne les ados de 6e à la 3e. Inscription en début d'année.",
      },
      {
        etape: 'Année de préparation',
        description: "Rencontres, temps forts, retraite : votre ado avance avec d'autres jeunes.",
      },
      {
        etape: 'Célébration',
        description:
          "La profession de foi est célébrée au cours d'une messe, souvent en mai ou juin.",
      },
    ],
    quiContacter: 'eap',
    delaiTypique: 'Une année scolaire de préparation',
    coutIndicatif: "Participation libre aux frais d'aumônerie",
    documentsRequis: [],
    liensComplementaires: [],
    schemaFaq: [
      {
        question: "Profession de foi et confirmation, c'est pareil ?",
        reponse:
          'Non. La profession de foi est un temps fort pastoral, sans nouveau sacrement. La confirmation, elle, est le sacrement qui complète le baptême — généralement quelques années plus tard.',
      },
    ],
  },

  {
    slug: 'confirmation',
    titre: 'Confirmation',
    sousTitre: 'Recevoir le sacrement qui complète le baptême et fortifie votre foi',
    icone: 'dove',
    categorie: 'sacrement',
    audience: ['adolescent', 'adulte'],
    urgence: 'standard',
    resume:
      "La confirmation complète le baptême et la première communion. Elle se reçoit librement, en adolescence ou à l'âge adulte, après un temps de préparation et de discernement.",
    prerequis: ['Être baptisé', 'Avoir un parrain ou une marraine de confirmation'],
    parcours: [
      {
        etape: 'Premier contact',
        description:
          "Vous vous manifestez auprès de la paroisse ou de l'aumônerie. Une rencontre simple pour faire connaissance.",
      },
      {
        etape: 'Préparation',
        description:
          'Un parcours de plusieurs mois (souvent une année), en groupe, mêlant rencontres, retraite et temps de partage.',
      },
      {
        etape: 'Célébration',
        description:
          "L'évêque (ou un prêtre délégué) célèbre la confirmation au cours d'une messe paroissiale ou diocésaine.",
      },
    ],
    quiContacter: 'pretre',
    delaiTypique: 'Préparation sur une année scolaire',
    coutIndicatif: 'Offrande libre',
    documentsRequis: ['Certificat de baptême', 'Certificat de première communion (si disponible)'],
    liensComplementaires: [],
    schemaFaq: [
      {
        question: "Je n'ai pas été confirmé adolescent, est-ce trop tard ?",
        reponse:
          "Jamais. De plus en plus d'adultes demandent la confirmation. Un parcours spécifique adulte vous accompagne, à votre rythme.",
      },
    ],
  },

  {
    slug: 'confession',
    titre: 'Confession (réconciliation)',
    sousTitre: 'Demander le sacrement du pardon, en toute confiance et confidentialité',
    icone: 'cross',
    categorie: 'sacrement',
    audience: ['tous'],
    urgence: 'standard',
    resume:
      "La confession (aussi appelée réconciliation) est un temps de parole avec un prêtre, sous le secret absolu. Vous pouvez y déposer ce qui pèse, et recevoir le pardon de Dieu. Pas besoin d'être un habitué : vous venez comme vous êtes.",
    prerequis: [],
    parcours: [
      {
        etape: 'Horaires affichés',
        description:
          'Plusieurs créneaux hebdomadaires sont prévus dans chacune des paroisses. Vous pouvez venir sans rendez-vous.',
      },
      {
        etape: 'Sur rendez-vous',
        description:
          'Vous pouvez aussi prendre rendez-vous directement avec un prêtre, à tout moment.',
      },
      {
        etape: 'Le sacrement',
        description:
          'Un temps de quelques minutes, parfois plus long si vous en éprouvez le besoin. Le prêtre est tenu au secret absolu.',
      },
    ],
    quiContacter: 'pretre',
    delaiTypique: 'Disponible chaque semaine, sans rendez-vous',
    coutIndicatif: null,
    documentsRequis: [],
    liensComplementaires: [],
    schemaFaq: [
      {
        question: "Je n'ai pas confessé depuis longtemps, est-ce un problème ?",
        reponse:
          'Aucunement. Beaucoup de gens reviennent après des années. Le prêtre vous accompagne simplement, sans jugement.',
      },
      {
        question: 'Le prêtre peut-il répéter ce que je lui ai confié ?',
        reponse:
          'Jamais. Le secret de la confession est absolu : aucun prêtre ne peut le rompre, sous aucun prétexte.',
      },
    ],
  },

  {
    slug: 'mariage',
    titre: 'Mariage',
    sousTitre: "Préparer votre mariage à l'église, en couple, avec un accompagnement personnel",
    icone: 'rings',
    categorie: 'sacrement',
    audience: ['adulte'],
    urgence: 'standard',
    resume:
      "Le mariage à l'église est un engagement libre, fidèle, fécond et pour la vie. Il se prépare en couple, en plusieurs rencontres, avec un prêtre ou un couple accompagnateur.",
    prerequis: [
      "Au moins l'un des deux fiancés doit être baptisé catholique",
      'Être libre de tout engagement précédent (ou avoir effectué les démarches de reconnaissance de nullité si besoin)',
    ],
    parcours: [
      {
        etape: 'Premier contact',
        description:
          'Contactez la paroisse au minimum 9 à 12 mois avant la date envisagée. Un premier rendez-vous est fixé.',
      },
      {
        etape: 'Préparation au mariage',
        description:
          "Un parcours en plusieurs rencontres avec d'autres couples et un accompagnement spirituel — souvent réparti sur 6 mois.",
      },
      {
        etape: 'Dossier administratif',
        description:
          "Constitution du dossier (actes de baptême, déclaration d'intention, etc.) avec l'aide de la paroisse.",
      },
      {
        etape: 'Célébration',
        description:
          'Le mariage est célébré dans la paroisse choisie, généralement après ou avant le mariage civil.',
      },
    ],
    quiContacter: 'pretre',
    delaiTypique: "Prévoir au minimum 9 à 12 mois à l'avance",
    coutIndicatif: 'Offrande libre (une participation aux frais de cérémonie peut être proposée)',
    documentsRequis: [
      'Actes de baptême récents (datés de moins de 6 mois) des fiancés',
      "Pièce d'identité",
      'Acte de mariage civil (avant la célébration religieuse)',
    ],
    liensComplementaires: [],
    schemaFaq: [
      {
        question: "L'un de nous deux n'est pas catholique, est-ce possible ?",
        reponse:
          "Oui. Un mariage entre un catholique et une personne d'une autre confession (ou non-baptisée) est possible, avec une autorisation spécifique. Le prêtre vous accompagne dans la démarche.",
      },
    ],
  },

  {
    slug: 'obseques',
    titre: 'Obsèques',
    sousTitre: 'Organiser des obsèques chrétiennes pour un proche — nous sommes là',
    icone: 'candle',
    categorie: 'pastoral',
    audience: ['endeuilles', 'famille'],
    urgence: 'urgent',
    resume:
      "Vous venez de perdre un proche. Nous sommes là pour vous accompagner dans l'organisation d'une cérémonie chrétienne, à l'église ou au cimetière. Un numéro dédié est joignable 7j/7 pour répondre rapidement.",
    prerequis: [],
    parcours: [
      {
        etape: 'Premier contact (urgent)',
        description:
          "Appelez le numéro de la veille obsèques. Quelqu'un vous répond rapidement, vous écoute et organise une rencontre.",
      },
      {
        etape: 'Rencontre de préparation',
        description:
          "Avec un prêtre ou une équipe d'accompagnement des familles en deuil. Vous évoquez ensemble la personne défunte et la cérémonie.",
      },
      {
        etape: 'Célébration',
        description:
          "Une cérémonie d'obsèques chrétienne, à l'église ou au cimetière, qui rend hommage à la personne et confie le défunt à Dieu.",
      },
      {
        etape: 'Après les obsèques',
        description:
          'Vous pouvez rester en lien avec la paroisse : messe de souvenir, accompagnement de deuil, écoute.',
      },
    ],
    quiContacter: 'urgence-obseques',
    delaiTypique: 'Réponse rapide, généralement dans les 24 heures',
    coutIndicatif: 'Offrande libre',
    documentsRequis: [],
    liensComplementaires: [
      {
        label: 'Page veille obsèques (24/7)',
        url: '/veille-obseques',
      },
    ],
    schemaFaq: [
      {
        question:
          "Mon proche n'était pas pratiquant — peut-on quand même célébrer ses obsèques à l'église ?",
        reponse:
          "Oui, sans aucun doute. L'Église accueille toutes les familles en deuil. Le seul critère est le désir de la famille (ou de la personne défunte si elle l'avait exprimé) de cérémonie chrétienne.",
      },
    ],
  },

  {
    slug: 'premiere-fois',
    titre: "Première fois à l'église",
    sousTitre:
      "Vous n'y connaissez rien, vous vous posez des questions, vous revenez après des années — bienvenue",
    icone: 'door',
    categorie: 'accueil',
    audience: ['curieux'],
    urgence: 'standard',
    resume:
      "Vous n'avez jamais mis les pieds dans une église, ou vous revenez après un long éloignement, ou simplement vous vous posez des questions sur la foi. C'est très bien. Vous pouvez venir comme vous êtes, à l'heure que vous voulez. Personne ne vous demandera rien.",
    prerequis: [],
    parcours: [
      {
        etape: 'Venir visiter',
        description:
          'Les églises sont ouvertes en journée. Vous pouvez y entrer librement, vous asseoir, observer. Aucune obligation.',
      },
      {
        etape: 'Assister à une messe',
        description:
          'Vous pouvez assister à une messe dominicale ou en semaine, sans obligation de participer. Ce qui se passe vous sera expliqué si vous le demandez.',
      },
      {
        etape: "Discuter avec quelqu'un",
        description:
          "Vous pouvez écrire ou demander à rencontrer un prêtre, un paroissien, ou un membre de l'équipe d'accueil. Vous posez les questions que vous voulez.",
      },
      {
        etape: 'Aller plus loin si vous le souhaitez',
        description:
          'Catéchuménat pour adultes, parcours Alpha, retraite : plusieurs chemins existent. Aucune obligation, juste des propositions.',
      },
    ],
    quiContacter: 'permanence',
    delaiTypique: 'Quand vous voulez — la porte est toujours ouverte',
    coutIndicatif: null,
    documentsRequis: [],
    liensComplementaires: [
      {
        label: 'Horaires des messes',
        url: '/horaires',
      },
    ],
    schemaFaq: [
      {
        question: 'Je ne suis pas baptisé, est-ce que je peux entrer dans une église ?',
        reponse:
          'Bien sûr. Les églises sont ouvertes à tous, sans condition. Personne ne vous demandera votre confession ni vos croyances.',
      },
      {
        question: "Je suis croyant·e d'une autre religion, est-ce que je peux venir ?",
        reponse:
          "Oui, vous êtes bienvenu·e. Beaucoup de personnes d'autres confessions visitent les églises, par curiosité ou par respect.",
      },
    ],
  },
]
