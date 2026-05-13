import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  generateFeuillePdf,
  GenerateFeuilleInputSchema,
  InvalidWeekStartError,
} from '@/lib/feuille-paroissiale/generate-pdf'

// Mocks
vi.mock('@react-pdf/renderer', () => ({
  renderToBuffer: vi.fn(async () => Buffer.from('fake-pdf')),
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

vi.mock('@/lib/env', () => ({
  getEnv: () => ({
    NEXT_PUBLIC_SITE_URL: 'https://nimes-sud.example',
    DIOCESE_LOGO_URL: undefined,
  }),
}))

vi.mock('@/lib/feuille-paroissiale/qr', () => ({
  generateFeuilleQrDataUrl: vi.fn(async () => 'data:image/png;base64,FAKEQR'),
}))

vi.mock('@/lib/feuille-paroissiale/document', () => ({
  FeuilleParoissialeDocument: vi.fn(() => null),
}))

vi.mock('@/lib/feuille-paroissiale/data-loaders', () => ({
  loadParoisse: vi.fn(),
  loadHorairesForWeek: vi.fn(() => []),
  loadDevotions: vi.fn(() => ({})),
  loadAnnoncesForWeek: vi.fn(() => []),
  loadEvenementsForWeek: vi.fn(() => []),
  loadVieParoisseForWeek: vi.fn(() => []),
  loadTopIntentionsPriere: vi.fn(() => []),
  loadLecturesDimanche: vi.fn(() => null),
  loadLiturgicalInfo: vi.fn(() => ({
    nomDimanche: '3ᵉ dimanche de Pâques',
    couleur: 'Blanche',
    tempsLiturgique: 'Temps de Pâques',
  })),
}))

// Dynamic import du mocké
async function getMocks() {
  const { loadParoisse } = await import('@/lib/feuille-paroissiale/data-loaders')
  const { renderToBuffer } = await import('@react-pdf/renderer')
  return { loadParoisse, renderToBuffer }
}

describe('generateFeuillePdf', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const validMonday = new Date('2026-05-11T00:00:00.000+02:00') // Lundi 11 mai 2026

  const basePayload = {
    find: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  } as unknown as import('payload').Payload

  it('génère un PDF non vide pour une paroisse valide', async () => {
    const { loadParoisse } = await getMocks()
    vi.mocked(loadParoisse).mockResolvedValue({
      id: 1,
      nom: 'Bethléem',
      slug: 'bethleem',
      horairesActifs: 'hiver',
      createdAt: '',
      updatedAt: '',
    } as import('@/payload-types').Paroisse)

    const result = await generateFeuillePdf({
      paroisseSlug: 'bethleem',
      weekStart: validMonday,
      payload: basePayload,
    })

    expect(result.buffer).toBeInstanceOf(Buffer)
    expect(result.byteSize).toBeGreaterThan(0)
    expect(result.contentHash).toMatch(/^[a-f0-9]{64}$/)
    expect(result.paroisseSlug).toBe('bethleem')
    expect(result.sections).toEqual({
      horaires: 0,
      annonces: 0,
      evenements: 0,
      intentions: 0,
      vieParoisse: 0,
      lecturesDimanche: false,
    })
  })

  it('est déterministe (même hash pour deux appels)', async () => {
    const { loadParoisse, renderToBuffer } = await getMocks()
    vi.mocked(loadParoisse).mockResolvedValue({
      id: 1,
      nom: 'Bethléem',
      slug: 'bethleem',
      horairesActifs: 'hiver',
      createdAt: '',
      updatedAt: '',
    } as import('@/payload-types').Paroisse)

    // Même buffer → même hash
    const result1 = await generateFeuillePdf({
      paroisseSlug: 'bethleem',
      weekStart: validMonday,
      payload: basePayload,
    })
    const result2 = await generateFeuillePdf({
      paroisseSlug: 'bethleem',
      weekStart: validMonday,
      payload: basePayload,
    })

    expect(result1.contentHash).toBe(result2.contentHash)
  })

  it("throw InvalidWeekStartError si weekStart n'est pas un lundi", async () => {
    const tuesday = new Date('2026-05-12T00:00:00.000+02:00') // Mardi

    await expect(
      generateFeuillePdf({
        paroisseSlug: 'bethleem',
        weekStart: tuesday,
        payload: basePayload,
      }),
    ).rejects.toThrow(InvalidWeekStartError)
  })

  it('throw si paroisseSlug non whitelisté', async () => {
    await expect(
      generateFeuillePdf({
        paroisseSlug: 'invalid-slug',
        weekStart: validMonday,
        payload: basePayload,
      } as never),
    ).rejects.toThrow()
  })

  it('génère un PDF même avec une paroisse vide (empty state)', async () => {
    const { loadParoisse } = await getMocks()
    vi.mocked(loadParoisse).mockResolvedValue({
      id: 1,
      nom: 'Nouvelle Paroisse',
      slug: 'bethleem',
      horairesActifs: 'hiver',
      createdAt: '',
      updatedAt: '',
    } as import('@/payload-types').Paroisse)

    const result = await generateFeuillePdf({
      paroisseSlug: 'bethleem',
      weekStart: validMonday,
      payload: basePayload,
    })

    expect(result.buffer).toBeInstanceOf(Buffer)
    expect(result.sections.horaires).toBe(0)
    expect(result.sections.annonces).toBe(0)
  })
})

describe('GenerateFeuilleInputSchema', () => {
  it('accepte un lundi valide', () => {
    const monday = new Date('2026-05-11T00:00:00.000+02:00')
    const result = GenerateFeuilleInputSchema.safeParse({
      paroisseSlug: 'bethleem',
      weekStart: monday,
      payload: {},
    })
    expect(result.success).toBe(true)
  })

  it('rejette un dimanche', () => {
    const sunday = new Date('2026-05-10T00:00:00.000+02:00')
    const result = GenerateFeuilleInputSchema.safeParse({
      paroisseSlug: 'bethleem',
      weekStart: sunday,
      payload: {},
    })
    expect(result.success).toBe(false)
  })
})
