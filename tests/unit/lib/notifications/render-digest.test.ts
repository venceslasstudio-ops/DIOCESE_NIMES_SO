import { describe, expect, it, vi } from 'vitest'

import {
  filterSnapshotForRecipient,
  makeUnsubscribeToken,
  renderDigest,
} from '@/lib/notifications/render-digest'
import type { DigestSnapshot } from '@/lib/notifications/digest-types'

vi.mock('@/lib/env', () => ({
  getEnv: () => ({
    NEXT_PUBLIC_SITE_URL: 'https://nimes-sud.test',
    DIGEST_UNSUBSCRIBE_SECRET: '0123456789abcdef0123456789abcdef',
  }),
}))

const snapshot: DigestSnapshot = {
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

describe('renderDigest', () => {
  it('rend subject, preheader, HTML et texte avec UTM et footer obligatoire', async () => {
    const output = await renderDigest(snapshot, {
      id: 7,
      firstName: 'Samy',
      email: 'samy@example.com',
      paroissePrincipaleSlug: 'bethleem',
      paroissePrincipaleNom: 'Bethléem',
      paroissePrincipaleCouleur: '#8B5CF6',
      followedParoisseSlugs: ['bethleem', 'saint-pierre'],
      unsubscribeToken: 'token-test',
    })

    expect(output.subject.length).toBeLessThanOrEqual(60)
    expect(output.subject).toContain('Bethléem')
    expect(output.preheader).toBe('Cette semaine à Bethléem — 3 nouveautés')
    expect(output.html).toContain('utm_source=digest')
    expect(output.html).toContain('utm_campaign=2026-W19')
    expect(output.html).toContain('https://nimes-sud.test/api/digest/unsubscribe?token=')
    expect(output.html).toContain('userId=7')
    expect(output.html).toContain('Adresse postale')
    expect(output.html).toContain('https://nimes-sud.test/parametres/notifications')
    expect(output.html).toContain('https://nimes-sud.test/mentions-legales')
    expect(Buffer.byteLength(output.html, 'utf8')).toBeLessThan(102 * 1024)
    expect(output.text).toContain('Bonjour Samy')
    expect(output.text).toContain('Vie de la paroisse')
    expect(output.text).toContain('https://nimes-sud.test/api/digest/unsubscribe')
  })

  it('filtre le snapshot par paroisses suivies et marque vide si nécessaire', () => {
    const filtered = filterSnapshotForRecipient(snapshot, ['bethleem'])
    const empty = filterSnapshotForRecipient(snapshot, ['not-followed'])

    expect(filtered.totalCount).toBe(2)
    expect(filtered.sections.evenementsAVenir).toHaveLength(0)
    expect(empty.isEmpty).toBe(true)
  })

  it('génère un token HMAC stable sur userId + weekISO', () => {
    expect(makeUnsubscribeToken(7, '2026-W19')).toBe(makeUnsubscribeToken(7, '2026-W19'))
    expect(makeUnsubscribeToken(7, '2026-W19')).not.toBe(makeUnsubscribeToken(8, '2026-W19'))
    expect(makeUnsubscribeToken(7, '2026-W19')).toHaveLength(24)
  })
})
