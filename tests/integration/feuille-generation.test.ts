/**
 * Story 8.1 — Intégration : génération de feuille paroissiale
 *
 * Teste la fonction generateFeuillePdf avec des fixtures Payload mockées.
 * Vérifie que le PDF est généré, non vide, et que les métadonnées
 * de sections sont correctes.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockRenderToBuffer = vi.hoisted(() => vi.fn(async () => Buffer.from('fake-pdf')))

vi.mock('@react-pdf/renderer', () => ({
  renderToBuffer: mockRenderToBuffer,
  Font: { register: vi.fn() },
}))

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    error: vi.fn(),
  },
}))

vi.mock('@/lib/feuille-paroissiale/fonts', () => ({
  registerFonts: vi.fn(),
}))

vi.mock('@/lib/feuille-paroissiale/document', () => ({
  FeuilleParoissialeDocument: vi.fn(() => null),
}))

vi.mock('@/lib/env', () => ({
  getEnv: () => ({
    NEXT_PUBLIC_SITE_URL: 'https://nimes-sud.example',
    DIOCESE_LOGO_URL: undefined,
  }),
}))

vi.mock('@/lib/feuille-paroissiale/qr', () => ({
  generateFeuilleQrDataUrl: vi.fn(async () => 'data:image/png;base64,FAKEQR'),
}))

import { generateFeuillePdf } from '@/lib/feuille-paroissiale/generate-pdf'
import type { Paroisse } from '@/payload-types'

function makePayload(overrides: { find?: unknown } = {}) {
  return {
    find: vi.fn(async ({ collection }: { collection: string }) => {
      if (collection === 'paroisses') {
        return { docs: [PAROISSE_FIXTURE] }
      }
      if (collection === 'annonces') {
        return { docs: ANNONCES_FIXTURE }
      }
      if (collection === 'evenements') {
        return { docs: EVENEMENTS_FIXTURE }
      }
      if (collection === 'vie-paroisse') {
        return { docs: VIE_PAROISSE_FIXTURE }
      }
      if (collection === 'intentions-priere') {
        return { docs: INTENTIONS_FIXTURE }
      }
      if (collection === 'aelf-cache') {
        return { docs: [] }
      }
      return { docs: [] }
    }),
    ...overrides,
  } as unknown as import('payload').Payload
}

const PAROISSE_FIXTURE: Paroisse = {
  id: 1,
  nom: 'Bethléem',
  slug: 'bethleem',
  horairesActifs: 'hiver',
  horairesHiver: {
    semaine: [
      { jour: 'mardi', heure: '18h30' },
      { jour: 'dimanche', heure: '10h30' },
    ],
  },
  confession: 'Samedi 17h-18h',
  adoration: 'Jeudi 20h',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const ANNONCES_FIXTURE = [
  {
    id: 1,
    titre: 'Réunion des bénévoles',
    extrait: 'Réunion ce samedi.',
    paroisse: 1,
    statut: 'published',
    createdAt: '',
    updatedAt: '',
  },
]

const EVENEMENTS_FIXTURE = [
  {
    id: 1,
    titre: 'Messe spéciale',
    dateDebut: '2026-05-14T10:00:00.000Z',
    paroisses: [1],
    statut: 'published',
    categorie: 'messe',
    createdAt: '',
    updatedAt: '',
  },
]

const VIE_PAROISSE_FIXTURE = [
  {
    id: 1,
    type: 'bapteme',
    nomPrincipal: 'Marie',
    dateEvenement: '2026-05-05',
    paroisse: 1,
    statut: 'published',
    consentementPublication: true,
    createdAt: '',
    updatedAt: '',
  },
]

const INTENTIONS_FIXTURE = [
  {
    id: 1,
    texte: 'Pour la paix dans le monde',
    statut: 'approved',
    anonyme: true,
    createdAt: '',
    updatedAt: '',
  },
]

describe('generateFeuillePdf — intégration', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRenderToBuffer.mockResolvedValue(Buffer.from('fake-pdf'))
  })

  it('génère un PDF avec toutes les sections présentes', async () => {
    const payload = makePayload()
    const weekStart = new Date('2026-05-11T00:00:00.000+02:00')

    const result = await generateFeuillePdf({
      paroisseSlug: 'bethleem',
      weekStart,
      payload,
    })

    expect(result.buffer).toBeInstanceOf(Buffer)
    expect(result.sections.horaires).toBe(2)
    expect(result.sections.annonces).toBe(1)
    expect(result.sections.evenements).toBe(1)
    expect(result.sections.vieParoisse).toBe(1)
    expect(result.sections.intentions).toBe(1)
    expect(result.sections.lecturesDimanche).toBe(false) // cache vide
    expect(result.contentHash).toMatch(/^[a-f0-9]{64}$/)
  })

  it('respecte maxAnnonces et maxEvenements', async () => {
    const payload = makePayload()
    const weekStart = new Date('2026-05-11T00:00:00.000+02:00')

    const result = await generateFeuillePdf({
      paroisseSlug: 'bethleem',
      weekStart,
      payload,
      options: { maxAnnonces: 1, maxEvenements: 1 },
    })

    expect(result.sections.annonces).toBe(1)
    expect(result.sections.evenements).toBe(1)
  })

  it('désactive vieParoisse et intentions via options', async () => {
    const payload = makePayload()
    const weekStart = new Date('2026-05-11T00:00:00.000+02:00')

    const result = await generateFeuillePdf({
      paroisseSlug: 'bethleem',
      weekStart,
      payload,
      options: { includeVieParoisse: false, includeIntentionsPriere: false },
    })

    expect(result.sections.vieParoisse).toBe(0)
    expect(result.sections.intentions).toBe(0)
  })
})
