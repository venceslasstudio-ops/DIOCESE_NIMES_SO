import { describe, expect, it, vi } from 'vitest'

import { composeDigest } from '@/lib/notifications/compose-digest'

vi.mock('@/lib/env', () => ({
  getEnv: () => ({ NEXT_PUBLIC_SITE_URL: 'https://nimes-sud.test' }),
}))

function payloadWith(collectionDocs: Record<string, unknown[]>) {
  return {
    find: vi.fn(({ collection }: { collection: string }) =>
      Promise.resolve({
        docs: collectionDocs[collection] ?? [],
        totalDocs: collectionDocs[collection]?.length ?? 0,
      }),
    ),
  }
}

describe('composeDigest', () => {
  it('compose un snapshot hebdomadaire avec plage temporelle, tri et URLs absolues', async () => {
    const payload = payloadWith({
      annonces: [
        {
          id: 2,
          titre: 'Ancienne ignorée par mock mais triée après',
          slug: 'ancienne',
          extrait: 'Extrait ancien',
          publishedAt: '2026-05-04T08:00:00.000Z',
          paroisse: { slug: 'bethleem', nom: 'Bethléem', couleur: '#8B5CF6' },
        },
        {
          id: 1,
          titre: 'Annonce récente',
          slug: 'annonce-recente',
          extrait: 'Un extrait très clair pour le digest',
          publishedAt: '2026-05-09T08:00:00.000Z',
          paroisse: { slug: 'bethleem', nom: 'Bethléem', couleur: '#8B5CF6' },
        },
      ],
      evenements: [
        {
          id: 10,
          titre: 'Adoration',
          slug: 'adoration',
          dateDebut: '2026-05-06T18:00:00.000Z',
          lieu: 'Église',
          paroisses: [{ slug: 'bethleem', nom: 'Bethléem' }],
        },
      ],
      homelies: [],
      missions: [],
      'intentions-priere': [],
      'vie-paroisse': [],
    })

    const snapshot = await composeDigest(payload, '2026-W19')

    expect(snapshot.weekLabel).toBe('Semaine du 4 au 10 mai 2026')
    expect(snapshot.isEmpty).toBe(false)
    expect(snapshot.sections.annoncesNouvelles[0]?.paroisseSlug).toBe('bethleem')
    expect(snapshot.sections.annoncesNouvelles[0]?.items.map((item) => item.id)).toEqual(['1', '2'])
    expect(snapshot.sections.annoncesNouvelles[0]?.items[0]?.url).toBe(
      'https://nimes-sud.test/annonces/annonce-recente',
    )
    expect(snapshot.sections.evenementsAVenir[0]?.items[0]?.url).toBe(
      'https://nimes-sud.test/communaute/calendrier/adoration',
    )
    expect(payload.find).toHaveBeenCalledWith(expect.objectContaining({ collection: 'annonces' }))
  })

  it('applique les limites par section et expose les comptes masqués', async () => {
    const annonces = Array.from({ length: 10 }, (_, index) => ({
      id: index + 1,
      titre: `Annonce ${String(index + 1)}`,
      slug: `annonce-${String(index + 1)}`,
      extrait: 'Extrait',
      publishedAt: `2026-05-${String(10 - index).padStart(2, '0')}T08:00:00.000Z`,
      paroisse: { slug: 'saint-pierre', nom: 'Saint-Pierre' },
    }))
    const payload = payloadWith({
      annonces,
      evenements: [],
      homelies: [],
      missions: [],
      'intentions-priere': [],
      'vie-paroisse': [],
    })

    const snapshot = await composeDigest(payload, '2026-W19')

    expect(snapshot.sections.annoncesNouvelles[0]?.items).toHaveLength(8)
    expect(snapshot.hiddenCounts.annoncesNouvelles).toBe(2)
  })

  it('retourne un snapshot vide si toutes les sections sont vides', async () => {
    const payload = payloadWith({
      annonces: [],
      evenements: [],
      homelies: [],
      missions: [],
      'intentions-priere': [],
      'vie-paroisse': [],
    })

    const snapshot = await composeDigest(payload, '2026-W19')

    expect(snapshot.isEmpty).toBe(true)
    expect(snapshot.totalCount).toBe(0)
  })
})
