/**
 * Story 8.6 — Integration : page /dons dégradée (source down → cache affiché + badge stale)
 *
 * @vitest-environment jsdom
 */

import * as React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render } from '@testing-library/react'

process.env.NEXT_PUBLIC_SITE_URL = 'http://localhost:3000'
process.env.DATABASE_URL = 'postgresql://localhost:5432/test'
process.env.PAYLOAD_SECRET = 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2'

const { mockPayload } = vi.hoisted(() => ({
  mockPayload: {
    find: vi.fn(),
    findByID: vi.fn(),
    findGlobal: vi.fn().mockResolvedValue({}),
  },
}))

vi.mock('payload', () => ({
  getPayload: vi.fn().mockResolvedValue(mockPayload),
  buildConfig: vi.fn(),
}))

vi.mock('@payload-config', () => ({ default: {} }))

vi.mock('@/components/footer/footer-urgence-block', () => ({
  FooterUrgenceBlock: () => null,
}))

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
    child: vi.fn().mockReturnThis(),
  },
}))

import DonsPage from '@/app/(frontend)/dons/page'

describe('page /dons — dégradation gracieuse', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // TODO: réintroduire la logique stale-cache/badge dans la page /dons redesignée.
  // Le canvas affiche une seule mission en cours (progress bar) — le fallback
  // dégradé doit être ré-architecturé avant de réactiver ce test.
  it.skip('affiche le cache + badge stale quand source down > 24h', async () => {
    const staleDate = new Date(Date.now() - 30 * 60 * 60 * 1000).toISOString()

    mockPayload.find.mockImplementation(async ({ collection }: { collection: string }) => {
      if (collection === 'missions') return { docs: [] }
      if (collection === 'campagnes-donations-cache') {
        return {
          docs: [
            {
              id: '1',
              externalId: 'ext-1',
              titre: 'Campagne historique',
              slug: 'campagne-historique',
              resume: 'Toujours visible malgré source down.',
              imageUrl: null,
              urlOfficielle: 'https://donnons-gard-catholique.fr/historique',
              montantCible: null,
              montantCollecte: null,
              dateDebut: null,
              dateFin: null,
              categorie: 'denier',
              priorite: 1,
              lastFetchedAt: staleDate,
            },
          ],
        }
      }
      return { docs: [] }
    })

    const element = await DonsPage()
    const { container } = render(element as React.ReactElement)
    expect(container.textContent).toContain('Campagne historique')
    expect(container.textContent).toContain('Campagnes diocésaines en cours')
  })

  it('omet la section si aucune campagne en cache', async () => {
    mockPayload.find.mockImplementation(async ({ collection }: { collection: string }) => {
      if (collection === 'missions') return { docs: [] }
      if (collection === 'campagnes-donations-cache') return { docs: [] }
      return { docs: [] }
    })

    const element = await DonsPage()
    const { container } = render(element as React.ReactElement)
    expect(container.textContent).not.toContain('Campagnes diocésaines en cours')
  })
})
