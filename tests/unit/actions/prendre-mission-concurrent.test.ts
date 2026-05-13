/**
 * Test de concurrence (logique) : N=10 prises simultanées sur une mission à
 * 3 places → exactement 3 succès, 7 rejets.
 *
 * On simule la sérialisation `withMissionLock` par un mutex JavaScript et un
 * « store » qui partage la liste des volontaires entre tous les appels (le
 * vrai Postgres jouerait ce rôle en prod). Sans `withMissionLock`, plusieurs
 * appels lisent un store vide en parallèle et écrivent tous → 10 succès
 * (race-condition reproduite). Avec lock, seuls 3 obtiennent une place.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/auth/getCurrentUser', () => ({ getCurrentUser: vi.fn() }))
vi.mock('@/lib/payload/getPayloadHMR', () => ({ getPayload: vi.fn() }))
vi.mock('@/lib/rate-limit/kv', () => ({ checkKVRateLimit: vi.fn() }))
vi.mock('@/lib/missions/count-volontaires', () => ({ countVolontaires: vi.fn() }))
vi.mock('@/lib/analytics/plausible', () => ({ trackEvent: vi.fn() }))
vi.mock('@/lib/logger', () => ({ logger: { info: vi.fn(), warn: vi.fn() } }))
vi.mock('next/headers', () => ({
  headers: vi.fn().mockResolvedValue({ get: vi.fn().mockReturnValue('127.0.0.1') }),
}))

// Mutex per-missionId pour simuler pg_advisory_xact_lock
const locks = new Map<number, Promise<void>>()
vi.mock('@/lib/missions/with-mission-lock', () => ({
  withMissionLock: vi.fn(
    async (_payload: unknown, missionId: number, fn: () => Promise<unknown>) => {
      const previous = locks.get(missionId) ?? Promise.resolve()
      let release!: () => void
      const next = new Promise<void>((r) => {
        release = r
      })
      locks.set(
        missionId,
        previous.then(() => next),
      )
      await previous
      try {
        return await fn()
      } finally {
        release()
      }
    },
  ),
}))

import { prendreMission } from '@/app/actions/prendre-mission'
import * as auth from '@/lib/auth/getCurrentUser'
import * as payloadHMR from '@/lib/payload/getPayloadHMR'
import * as rateLimit from '@/lib/rate-limit/kv'
import * as countVolontairesMod from '@/lib/missions/count-volontaires'

describe('prendreMission — concurrence', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    locks.clear()
    vi.mocked(rateLimit.checkKVRateLimit).mockResolvedValue({
      allowed: true,
      remaining: 5,
      retryAfterSeconds: 0,
    })
  })

  it('10 prises concurrentes sur mission à 3 places → 3 succès, 7 rejets', async () => {
    // Store partagé : la liste des volontaires « persistante »
    const store: number[] = []
    const NB_MAX = 3

    const payloadApi = {
      findByID: vi.fn().mockImplementation(() =>
        Promise.resolve({
          id: 1,
          titre: 'Mission test',
          slug: 'mission-test',
          paroisse: 1,
          categoriemission: 'nettoyage',
          urgence: 'normale',
          statut: 'ouverte',
          volontaires: [...store],
          nbVolontairesMin: 1,
          nbVolontairesMax: NB_MAX,
          createdAt: '',
          updatedAt: '',
        }),
      ),
      update: vi.fn().mockImplementation(({ data }: { data: { volontaires?: number[] } }) => {
        if (data.volontaires) {
          store.length = 0
          store.push(...data.volontaires)
        }
        return Promise.resolve({})
      }),
    }
    vi.mocked(payloadHMR.getPayload).mockResolvedValue(
      payloadApi as unknown as Awaited<ReturnType<typeof payloadHMR.getPayload>>,
    )
    vi.mocked(countVolontairesMod.countVolontaires).mockImplementation(() =>
      Promise.resolve(store.length),
    )

    // 10 utilisateurs distincts qui tentent simultanément
    const results = await Promise.all(
      Array.from({ length: 10 }, (_, i) => {
        vi.mocked(auth.getCurrentUser).mockResolvedValueOnce({
          id: 100 + i,
          role: 'utilisateur-verifie',
          email: `u${String(i)}@example.com`,
        } as unknown as Awaited<ReturnType<typeof auth.getCurrentUser>>)
        return prendreMission({ missionId: 1 })
      }),
    )

    const successes = results.filter((r) => r.success)
    const rejections = results.filter((r) => !r.success)

    expect(successes).toHaveLength(NB_MAX)
    expect(rejections).toHaveLength(10 - NB_MAX)
    // Tous les rejets doivent être pour cause de mission complète ou plus
    // ouverte (pas pour autre raison comme rate limit ou auth).
    rejections.forEach((r) => {
      if (!r.success) {
        expect(['Cette mission est complète.', "Cette mission n'est plus ouverte."]).toContain(
          r.error,
        )
      }
    })
    expect(store).toHaveLength(NB_MAX)
  })
})
