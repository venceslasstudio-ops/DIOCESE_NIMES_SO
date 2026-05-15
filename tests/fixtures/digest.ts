import type { DigestRecipient, DigestSnapshot } from '@/lib/notifications/digest-types'

export const goldenDigestRecipient: DigestRecipient = {
  id: 7,
  email: 'samy@example.com',
  firstName: 'Samy',
  paroissePrincipaleSlug: 'bethleem',
  paroissePrincipaleNom: 'Bethléem',
  paroissePrincipaleCouleur: '#8B5CF6',
  followedParoisseSlugs: ['bethleem', 'saint-pierre'],
  unsubscribeToken: 'token-test',
  unsubscribeUrl:
    'https://nimes-sud.test/api/digest/unsubscribe?token=token-test&userId=7&weekISO=2026-W19',
  preferencesUrl: 'https://nimes-sud.test/parametres/notifications',
  legalUrl: 'https://nimes-sud.test/mentions-legales',
}

export const goldenDigestSnapshot: DigestSnapshot = {
  weekISO: '2026-W19',
  weekLabel: 'Semaine du 4 au 10 mai 2026',
  isEmpty: false,
  totalCount: 3,
  hiddenCounts: {
    annoncesNouvelles: 0,
    evenementsAVenir: 0,
    homeliesPubliees: 0,
    missionsOuvertes: 0,
    intentionsRecentes: 0,
    vieParoisse: 0,
  },
  sections: {
    vieParoisse: [
      {
        id: 50,
        title: 'Baptême de Jeanne',
        excerpt: 'Joie de la paroisse',
        url: 'https://nimes-sud.test/vie-paroisse#bapteme-jeanne',
        date: '2026-05-09T10:00:00.000Z',
        paroisseSlug: 'bethleem',
        paroisseNom: 'Bethléem',
      },
    ],
    annoncesNouvelles: [
      {
        paroisseSlug: 'bethleem',
        paroisseNom: 'Bethléem',
        paroisseCouleur: '#8B5CF6',
        items: [
          {
            id: 1,
            title: 'Annonce récente',
            excerpt: 'Un extrait utile',
            url: 'https://nimes-sud.test/annonces/annonce-recente',
            date: '2026-05-09T08:00:00.000Z',
            paroisseSlug: 'bethleem',
            paroisseNom: 'Bethléem',
          },
        ],
      },
    ],
    evenementsAVenir: [
      {
        paroisseSlug: 'saint-pierre',
        paroisseNom: 'Saint-Pierre',
        items: [
          {
            id: 10,
            title: 'Adoration',
            excerpt: 'Église',
            url: 'https://nimes-sud.test/communaute/calendrier/adoration',
            date: '2026-05-06T18:00:00.000Z',
            paroisseSlug: 'saint-pierre',
            paroisseNom: 'Saint-Pierre',
          },
        ],
      },
    ],
    homeliesPubliees: [],
    missionsOuvertes: [],
    intentionsRecentes: [],
  },
}
