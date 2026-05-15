import { describe, it, expect, vi, beforeEach } from 'vitest'
import { prendreMission } from '@/app/actions/prendre-mission'
import * as auth from '@/lib/auth/getCurrentUser'
import * as payloadHMR from '@/lib/payload/getPayloadHMR'
import * as rateLimit from '@/lib/rate-limit/kv'
import * as countVolontaires from '@/lib/missions/count-volontaires'
import type { Utilisateur, Mission } from '@/payload-types'

vi.mock('@/lib/auth/getCurrentUser', () => ({
  getCurrentUser: vi.fn(),
}))

vi.mock('@/lib/payload/getPayloadHMR', () => ({
  getPayload: vi.fn(),
}))

vi.mock('@/lib/rate-limit/kv', () => ({
  checkKVRateLimit: vi.fn(),
}))

vi.mock('@/lib/missions/count-volontaires', () => ({
  countVolontaires: vi.fn(),
}))

// withMissionLock : on exécute simplement le callback (le test n'exerce pas
// la concurrence Postgres, voir tests/integration pour ça)
vi.mock('@/lib/missions/with-mission-lock', () => ({
  withMissionLock: vi.fn((_payload: unknown, _missionId: number, fn: () => Promise<unknown>) =>
    fn(),
  ),
}))

vi.mock('@/lib/analytics/plausible', () => ({
  trackEvent: vi.fn(),
}))

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
  },
}))

vi.mock('next/headers', () => ({
  headers: vi.fn().mockResolvedValue({
    get: vi.fn().mockReturnValue('127.0.0.1'),
  }),
}))

function createMockMission(overrides: Partial<Mission> = {}): Mission {
  return {
    id: 1,
    titre: 'Mission test',
    slug: 'mission-test',
    paroisse: 1,
    categoriemission: 'nettoyage',
    urgence: 'normale',
    statut: 'ouverte',
    volontaires: [],
    nbVolontairesMin: 2,
    nbVolontairesMax: 5,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  }
}

describe('prendreMission', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(rateLimit.checkKVRateLimit).mockResolvedValue({
      allowed: true,
      remaining: 4,
      retryAfterSeconds: 0,
    })
    vi.mocked(auth.getCurrentUser).mockResolvedValue({
      id: 1,
      role: 'utilisateur-verifie',
      email: 'test@example.com',
    } as unknown as Utilisateur)

    const payloadApi = {
      findByID: vi.fn(),
      find: vi.fn(),
      update: vi.fn(),
      create: vi.fn(),
    }
    vi.mocked(payloadHMR.getPayload).mockResolvedValue(
      payloadApi as unknown as Awaited<ReturnType<typeof payloadHMR.getPayload>>,
    )
  })

  it('devrait valider les entrées avec Zod', async () => {
    const result = await prendreMission({ missionId: '' })
    expect(result).toEqual({ success: false, error: 'Données invalides.' })
  })

  it("devrait rejeter si l'utilisateur n'est pas vérifié", async () => {
    vi.mocked(auth.getCurrentUser).mockResolvedValue({
      id: 1,
      role: 'utilisateur',
      email: 'test@example.com',
    } as unknown as Utilisateur)

    const result = await prendreMission({ missionId: 1 })
    expect(result).toEqual({
      success: false,
      error: 'Votre compte doit être vérifié pour participer.',
    })
  })

  it('devrait bloquer au rate limit', async () => {
    vi.mocked(rateLimit.checkKVRateLimit).mockResolvedValue({
      allowed: false,
      remaining: 0,
      retryAfterSeconds: 60,
    })
    const result = await prendreMission({ missionId: 1 })
    expect(result).toEqual({
      success: false,
      error: 'Trop de tentatives. Réessayez dans 10 minutes.',
    })
  })

  it("devrait rejeter si la mission n'est pas ouverte", async () => {
    const payloadApi = {
      findByID: vi.fn().mockResolvedValue(createMockMission({ statut: 'pourvue' })),
      update: vi.fn().mockResolvedValue({}),
    }
    vi.mocked(payloadHMR.getPayload).mockResolvedValue(
      payloadApi as unknown as Awaited<ReturnType<typeof payloadHMR.getPayload>>,
    )
    const result = await prendreMission({ missionId: 1 })
    expect(result).toEqual({
      success: false,
      error: "Cette mission n'est plus ouverte.",
    })
  })

  it('devrait rejeter si déjà volontaire', async () => {
    const mission = createMockMission({
      volontaires: [1],
    })
    const payloadApi = {
      findByID: vi.fn().mockResolvedValue(mission),
      update: vi.fn().mockResolvedValue({}),
    }
    vi.mocked(payloadHMR.getPayload).mockResolvedValue(
      payloadApi as unknown as Awaited<ReturnType<typeof payloadHMR.getPayload>>,
    )
    const result = await prendreMission({ missionId: 1 })
    expect(result).toEqual({
      success: false,
      error: 'Vous êtes déjà inscrit à cette mission.',
    })
  })

  it('devrait rejeter si max volontaires atteint', async () => {
    const mission = createMockMission({
      volontaires: [2, 3, 4, 5, 6],
      nbVolontairesMax: 5,
    })
    const payloadApi = {
      findByID: vi.fn().mockResolvedValue(mission),
      update: vi.fn().mockResolvedValue({}),
    }
    vi.mocked(payloadHMR.getPayload).mockResolvedValue(
      payloadApi as unknown as Awaited<ReturnType<typeof payloadHMR.getPayload>>,
    )
    const result = await prendreMission({ missionId: 1 })
    expect(result).toEqual({
      success: false,
      error: 'Cette mission est complète.',
    })
  })

  it('devrait réussir et garder le statut ouverte', async () => {
    const mission = createMockMission({
      volontaires: [],
      nbVolontairesMin: 3,
    })
    const payloadApi = {
      findByID: vi.fn().mockResolvedValue(mission),
      update: vi.fn().mockResolvedValue({}),
    }
    vi.mocked(payloadHMR.getPayload).mockResolvedValue(
      payloadApi as unknown as Awaited<ReturnType<typeof payloadHMR.getPayload>>,
    )
    vi.mocked(countVolontaires.countVolontaires).mockResolvedValue(1)

    const result = await prendreMission({ missionId: 1 })
    expect(result).toEqual({ success: true, statut: 'ouverte' })
  })

  it('devrait passer le statut à pourvue quand nbVolontairesMin atteint', async () => {
    const mission = createMockMission({
      volontaires: [2],
      nbVolontairesMin: 2,
    })
    const payloadApi = {
      findByID: vi.fn().mockResolvedValue(mission),
      update: vi.fn().mockResolvedValue({}),
    }
    vi.mocked(payloadHMR.getPayload).mockResolvedValue(
      payloadApi as unknown as Awaited<ReturnType<typeof payloadHMR.getPayload>>,
    )
    vi.mocked(countVolontaires.countVolontaires).mockResolvedValue(2)

    const result = await prendreMission({ missionId: 1 })
    expect(result).toEqual({ success: true, statut: 'pourvue' })
  })
})
