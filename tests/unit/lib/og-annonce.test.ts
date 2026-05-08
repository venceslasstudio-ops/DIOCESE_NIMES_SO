import { describe, it, expect, vi, beforeEach } from 'vitest'

// Smoke test : la route OG génère une réponse de type image
// Test en isolation — mock les dépendances lourdes (getPayload, fetch)

vi.mock('../../../lib/payload/getPayloadHMR', () => ({
  getPayload: vi.fn().mockResolvedValue({
    find: vi.fn().mockResolvedValue({
      docs: [
        {
          titre: 'Annonce test paroisse',
          paroisse: {
            id: 1,
            nom: 'Bethléem',
            slug: 'bethleem',
            couleur: '#7A9E7E',
          },
          statut: 'published',
        },
      ],
    }),
  }),
}))

// Mock global fetch pour la police (évite les requêtes réseau en test)
global.fetch = vi.fn().mockResolvedValue({
  ok: false,
  arrayBuffer: vi.fn(),
})

// Mock ImageResponse de next/og
vi.mock('next/og', () => ({
  ImageResponse: vi.fn(),
}))

describe('smoke test — route OG annonce', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Réinitialiser le mock fetch
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      arrayBuffer: vi.fn(),
    })
  })

  it('retourne 400 si le slug est absent', async () => {
    const { GET } = await import('../../../app/og/annonce/route')
    const req = new Request('http://localhost/og/annonce')
    const response = await GET(req)
    expect(response.status).toBe(400)
  })

  it('génère une ImageResponse (pas d\'erreur) pour un slug valide', async () => {
    const { GET } = await import('../../../app/og/annonce/route')
    const req = new Request('http://localhost/og/annonce?slug=annonce-test')

    // La route doit soit retourner une ImageResponse (instanceof), soit une Response
    // On vérifie juste que ça ne lève pas d'exception
    await expect(GET(req)).resolves.toBeDefined()
  })

  it('génère une image générique si le slug n\'existe pas en DB', async () => {
    const { getPayload } = await import('../../../lib/payload/getPayloadHMR')
    const mockGetPayload = vi.mocked(getPayload)
    mockGetPayload.mockResolvedValueOnce({
      find: vi.fn().mockResolvedValue({ docs: [] }),
    } as unknown as Awaited<ReturnType<typeof getPayload>>)

    const { GET } = await import('../../../app/og/annonce/route')
    const req = new Request('http://localhost/og/annonce?slug=slug-inexistant')

    await expect(GET(req)).resolves.toBeDefined()
  })
})
