import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { getNextMass } from '../../../../lib/horaires/get-next-mass'
import type { Paroisse, Evenement } from '../../../../payload-types'

const mockPayload = {
  find: vi.fn(),
}

vi.mock('../../../../lib/payload/getPayloadHMR', () => ({
  getPayload: vi.fn(() => Promise.resolve(mockPayload)),
}))

vi.mock('../../../../lib/logger', () => ({
  logger: {
    debug: vi.fn(),
    warn: vi.fn(),
  },
}))

function makeParoisse(overrides: Partial<Paroisse> & { slug: string; nom: string }): Paroisse {
  return {
    id: 1,
    adresse: null,
    telephone: null,
    email: null,
    photoCouvUrl: null,
    couleur: '#7a9e7e',
    horairesEte: null,
    horairesHiver: null,
    horairesActifs: 'hiver',
    adoration: null,
    confession: null,
    chapelet: null,
    coordonneesGps: { lat: null, lng: null },
    description: null,
    couleurLiturgiqueIfPrincipale: false,
    ordreAffichage: 0,
    updatedAt: '2026-01-01T00:00:00Z',
    createdAt: '2026-01-01T00:00:00Z',
    ...overrides,
  } as Paroisse
}

describe('getNextMass', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    mockPayload.find.mockReset()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('retourne null si aucune paroisse ne correspond', async () => {
    mockPayload.find.mockResolvedValue({ docs: [] })
    const result = await getNextMass({ paroisseSlug: 'inconnue' })
    expect(result).toBeNull()
  })

  it('ne lève pas si horairesHiver est une string malformée (safeParse fallback)', async () => {
    vi.setSystemTime(new Date('2026-05-09T18:00:00Z'))
    const paroisse = makeParoisse({
      id: 1,
      slug: 'bethleem',
      nom: 'Bethléem',
      horairesHiver: 'not-json' as unknown as Paroisse['horairesHiver'],
      horairesActifs: 'hiver',
    })
    mockPayload.find.mockImplementation(async (opts: { collection: string }) => {
      if (opts.collection === 'paroisses') return { docs: [paroisse] }
      return { docs: [] }
    })
    // Aucune messe parseable → null, mais pas d'exception
    await expect(getNextMass({ paroisseSlug: 'bethleem' })).resolves.toBeNull()
  })

  it('renvoie la messe dominicale quand now=samedi 18h', async () => {
    // 2026-05-09 18:00 UTC = samedi soir
    vi.setSystemTime(new Date('2026-05-09T18:00:00Z'))

    const paroisse = makeParoisse({
      id: 1,
      slug: 'bethleem',
      nom: 'Bethléem',
      horairesHiver: { dimanche: '10:00', samedi: '18:30', semaine: [] },
      horairesActifs: 'hiver',
    })

    mockPayload.find.mockImplementation(async (opts: { collection: string }) => {
      if (opts.collection === 'paroisses') return { docs: [paroisse] }
      return { docs: [] }
    })

    const result = await getNextMass({ paroisseSlug: 'bethleem' })
    expect(result).not.toBeNull()
    expect(result!.label).toBe('Messe dominicale')
    expect(result!.source).toBe('regulier')
  })

  it('renvoie la messe de semaine quand now=dimanche 11h45 (finished)', async () => {
    // 2026-05-10 11:45 UTC = dimanche après la messe des 10h (terminée à 11h15)
    vi.setSystemTime(new Date('2026-05-10T11:45:00Z'))

    const paroisse = makeParoisse({
      id: 1,
      slug: 'bethleem',
      nom: 'Bethléem',
      horairesHiver: {
        dimanche: '10:00',
        samedi: '18:30',
        semaine: [{ jour: 'mercredi', heure: '18:00' }],
      },
      horairesActifs: 'hiver',
    })

    mockPayload.find.mockImplementation(async (opts: { collection: string }) => {
      if (opts.collection === 'paroisses') return { docs: [paroisse] }
      return { docs: [] }
    })

    const result = await getNextMass({ paroisseSlug: 'bethleem' })
    expect(result).not.toBeNull()
    expect(result!.label).toContain('mer.')
  })

  it('mode toutes renvoie la plus proche parmi 2 paroisses', async () => {
    vi.setSystemTime(new Date('2026-05-10T11:45:00Z'))

    const p1 = makeParoisse({
      id: 1,
      slug: 'bethleem',
      nom: 'Bethléem',
      horairesHiver: { dimanche: '10:00', semaine: [{ jour: 'mercredi', heure: '18:00' }] },
      horairesActifs: 'hiver',
    })
    const p2 = makeParoisse({
      id: 2,
      slug: 'saint-pierre',
      nom: 'Saint-Pierre',
      horairesHiver: { dimanche: '10:00', semaine: [{ jour: 'mardi', heure: '18:00' }] },
      horairesActifs: 'hiver',
    })

    mockPayload.find.mockImplementation(async (opts: { collection: string }) => {
      if (opts.collection === 'paroisses') return { docs: [p1, p2] }
      return { docs: [] }
    })

    const result = await getNextMass({ paroisseSlug: 'toutes' })
    expect(result).not.toBeNull()
    // Mardi 18h est plus proche que mercredi 18h
    expect(result!.paroisseSlug).toBe('saint-pierre')
  })

  it("événement spécial qui chevauche régulier → spécial l'emporte", async () => {
    // 16:00 UTC = 18:00 Paris — la messe spéciale est à 18:30 Paris (dans 30 min)
    vi.setSystemTime(new Date('2026-05-09T16:00:00Z'))

    const paroisse = makeParoisse({
      id: 1,
      slug: 'bethleem',
      nom: 'Bethléem',
      horairesHiver: { dimanche: '10:00', samedi: '18:30', semaine: [] },
      horairesActifs: 'hiver',
    })

    const specialEvent: Evenement = {
      id: 1,
      titre: 'Messe chrismale',
      dateDebut: '2026-05-09T18:30:00+02:00',
      categorie: 'messe-speciale',
      paroisses: [paroisse],
      statut: 'published',
      updatedAt: '2026-05-01T00:00:00Z',
      createdAt: '2026-05-01T00:00:00Z',
    }

    mockPayload.find.mockImplementation(async (opts: { collection: string; where?: unknown }) => {
      if (opts.collection === 'paroisses') return { docs: [paroisse] }
      if (opts.collection === 'evenements') {
        // Distinguish special vs cancellation by where clause
        const whereStr = JSON.stringify(opts.where)
        if (whereStr.includes('annulation-messe')) return { docs: [] }
        return { docs: [specialEvent] }
      }
      return { docs: [] }
    })

    const result = await getNextMass({ paroisseSlug: 'bethleem' })
    expect(result).not.toBeNull()
    expect(result!.label).toBe('Messe chrismale')
    expect(result!.source).toBe('special')
  })

  it('événement annulation → skip horaire régulier', async () => {
    vi.setSystemTime(new Date('2026-05-09T18:00:00Z'))

    const paroisse = makeParoisse({
      id: 1,
      slug: 'bethleem',
      nom: 'Bethléem',
      horairesHiver: {
        dimanche: '10:00',
        samedi: '18:30',
        semaine: [{ jour: 'mercredi', heure: '18:00' }],
      },
      horairesActifs: 'hiver',
    })

    const cancelEvent: Evenement = {
      id: 1,
      titre: 'Messe annulée',
      dateDebut: '2026-05-09T18:30:00+02:00',
      categorie: 'annulation-messe',
      paroisses: [paroisse],
      statut: 'published',
      updatedAt: '2026-05-01T00:00:00Z',
      createdAt: '2026-05-01T00:00:00Z',
    }

    mockPayload.find.mockImplementation(async (opts: { collection: string; where?: unknown }) => {
      if (opts.collection === 'paroisses') return { docs: [paroisse] }
      if (opts.collection === 'evenements') {
        const whereStr = JSON.stringify(opts.where)
        if (whereStr.includes('annulation-messe')) return { docs: [cancelEvent] }
        return { docs: [] }
      }
      return { docs: [] }
    })

    const result = await getNextMass({ paroisseSlug: 'bethleem' })
    expect(result).not.toBeNull()
    // Le samedi 18h30 est annulé → prochaine = dimanche 10h
    expect(result!.label).toBe('Messe dominicale')
  })

  it('détecte le premier vendredi du mois', async () => {
    // 2026-04-30 20:00 UTC = jeudi soir, le vendredi 1er mai est le lendemain
    vi.setSystemTime(new Date('2026-04-30T20:00:00Z'))

    const paroisse = makeParoisse({
      id: 1,
      slug: 'bethleem',
      nom: 'Bethléem',
      horairesHiver: { dimanche: '10:00', semaine: [{ jour: 'vendredi', heure: '18:00' }] },
      horairesActifs: 'hiver',
    })

    mockPayload.find.mockImplementation(async (opts: { collection: string }) => {
      if (opts.collection === 'paroisses') return { docs: [paroisse] }
      return { docs: [] }
    })

    const result = await getNextMass({ paroisseSlug: 'bethleem' })
    expect(result).not.toBeNull()
    expect(result!.label).toBe('Messe du premier vendredi')
  })

  it("détecte Pâques sur l'horaire dominical", async () => {
    // 2026-04-04 20:00 UTC = samedi soir avant Pâques (dimanche 5 avril)
    vi.setSystemTime(new Date('2026-04-04T20:00:00Z'))

    const paroisse = makeParoisse({
      id: 1,
      slug: 'bethleem',
      nom: 'Bethléem',
      horairesHiver: { dimanche: '10:00', semaine: [] },
      horairesActifs: 'hiver',
    })

    mockPayload.find.mockImplementation(async (opts: { collection: string }) => {
      if (opts.collection === 'paroisses') return { docs: [paroisse] }
      return { docs: [] }
    })

    const result = await getNextMass({ paroisseSlug: 'bethleem' })
    expect(result).not.toBeNull()
    expect(result!.label).toBe('Pâques')
    expect(result!.couleurLiturgique).toBe('blanc')
  })

  it('détecte la Vigile pascale', async () => {
    // 2026-04-03 20:00 UTC = vendredi soir, samedi saint = 4 avril
    vi.setSystemTime(new Date('2026-04-03T20:00:00Z'))

    const paroisse = makeParoisse({
      id: 1,
      slug: 'bethleem',
      nom: 'Bethléem',
      horairesHiver: { dimanche: '10:00', samedi: '18:00', semaine: [] },
      horairesActifs: 'hiver',
    })

    mockPayload.find.mockImplementation(async (opts: { collection: string }) => {
      if (opts.collection === 'paroisses') return { docs: [paroisse] }
      return { docs: [] }
    })

    const result = await getNextMass({ paroisseSlug: 'bethleem' })
    expect(result).not.toBeNull()
    expect(result!.label).toBe('Vigile pascale')
  })

  it('DST printemps : calcul correct le 28 mars 2026', async () => {
    // 28 mars 2026 20:00 UTC. En Paris c'est 21:00 (heure d'hiver).
    // Dernière messe semaine = mercredi 25 mars 18h (déjà passée).
    // Prochaine = dimanche 29 mars 10h (heure d'été)
    vi.setSystemTime(new Date('2026-03-28T20:00:00Z'))

    const paroisse = makeParoisse({
      id: 1,
      slug: 'bethleem',
      nom: 'Bethléem',
      horairesHiver: { dimanche: '10:00', semaine: [{ jour: 'mercredi', heure: '18:00' }] },
      horairesActifs: 'hiver',
    })

    mockPayload.find.mockImplementation(async (opts: { collection: string }) => {
      if (opts.collection === 'paroisses') return { docs: [paroisse] }
      return { docs: [] }
    })

    const result = await getNextMass({ paroisseSlug: 'bethleem' })
    expect(result).not.toBeNull()
    expect(result!.label).toBe('Messe dominicale')
    // Vérifie que la date est bien le dimanche 29 mars et non le samedi 28
    expect(result!.dateTime).toMatch(/^2026-03-29T/)
  })

  it('DST automne : calcul correct le 25 octobre 2026', async () => {
    // 25 octobre 2026 18:00 UTC. En Paris c'est 19:00 (heure d'été).
    // Messe dominique le dimanche 25 octobre 10h00 Paris = 08:00 UTC (avant now)
    // donc finished. Prochaine = mercredi 28 octobre 18h00 Paris = 17:00 UTC (heure d'hiver)
    vi.setSystemTime(new Date('2026-10-25T18:00:00Z'))

    const paroisse = makeParoisse({
      id: 1,
      slug: 'bethleem',
      nom: 'Bethléem',
      horairesHiver: { dimanche: '10:00', semaine: [{ jour: 'mercredi', heure: '18:00' }] },
      horairesActifs: 'hiver',
    })

    mockPayload.find.mockImplementation(async (opts: { collection: string }) => {
      if (opts.collection === 'paroisses') return { docs: [paroisse] }
      return { docs: [] }
    })

    const result = await getNextMass({ paroisseSlug: 'bethleem' })
    expect(result).not.toBeNull()
    expect(result!.label).toContain('mer.')
    // Vérifie que la date est bien le mercredi 28 octobre
    expect(result!.dateTime).toMatch(/^2026-10-28T/)
  })

  it('utilise horairesEte quand horairesActifs="ete"', async () => {
    vi.setSystemTime(new Date('2026-05-09T18:00:00Z'))

    const paroisse = makeParoisse({
      id: 1,
      slug: 'bethleem',
      nom: 'Bethléem',
      horairesEte: { dimanche: '09:00', semaine: [] },
      horairesHiver: { dimanche: '10:00', semaine: [] },
      horairesActifs: 'ete',
    })

    mockPayload.find.mockImplementation(async (opts: { collection: string }) => {
      if (opts.collection === 'paroisses') return { docs: [paroisse] }
      return { docs: [] }
    })

    const result = await getNextMass({ paroisseSlug: 'bethleem' })
    expect(result).not.toBeNull()
    // 09:00 Paris en mai : l'ISO porte l'horloge murale Paris + offset
    // (le décalage -2 h historique était le bug « 16h30 au lieu de 18h30 »)
    expect(result!.dateTime).toContain('09:00:00.000+02:00')
  })
})
