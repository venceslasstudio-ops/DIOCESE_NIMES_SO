import { describe, it, expect, vi } from 'vitest'
import type { Payload } from 'payload'

vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}))

import {
  countConsecutiveSyncFailures,
  evaluateCircuitBreaker,
} from '../../../../lib/dons/circuit-breaker'

function makePayload(docs: { payloadDiff: Record<string, number> }[]): Payload {
  return {
    find: vi.fn().mockResolvedValue({ docs }),
  } as unknown as Payload
}

describe('circuit-breaker', () => {
  describe('countConsecutiveSyncFailures', () => {
    it('retourne 0 si le dernier sync a réussi', async () => {
      const payload = makePayload([
        { payloadDiff: { fetched: 5, errors: 0, created: 1, updated: 4, deactivated: 0 } },
        { payloadDiff: { fetched: 0, errors: 1 } },
      ])
      expect(await countConsecutiveSyncFailures(payload)).toBe(0)
    })

    it('compte les échecs consécutifs depuis le plus récent', async () => {
      const payload = makePayload([
        { payloadDiff: { fetched: 0, errors: 1 } },
        { payloadDiff: { fetched: 0, errors: 2 } },
        { payloadDiff: { fetched: 0, errors: 1 } },
        { payloadDiff: { fetched: 4, errors: 0, created: 0, updated: 4, deactivated: 0 } },
      ])
      expect(await countConsecutiveSyncFailures(payload)).toBe(3)
    })

    it("retourne 0 si pas d'historique", async () => {
      const payload = makePayload([])
      expect(await countConsecutiveSyncFailures(payload)).toBe(0)
    })

    it("retourne 0 en cas d'erreur DB (graceful)", async () => {
      const payload = {
        find: vi.fn().mockRejectedValue(new Error('DB down')),
      } as unknown as Payload
      expect(await countConsecutiveSyncFailures(payload)).toBe(0)
    })
  })

  describe('evaluateCircuitBreaker', () => {
    it('ouvre le breaker dès le seuil atteint (>= 5 par défaut)', async () => {
      const failures = Array.from({ length: 5 }, () => ({ payloadDiff: { fetched: 0, errors: 1 } }))
      const decision = await evaluateCircuitBreaker(makePayload(failures))
      expect(decision.open).toBe(true)
      expect(decision.consecutiveFailures).toBe(5)
      expect(decision.threshold).toBe(5)
    })

    it('ne déclenche pas le breaker en dessous du seuil', async () => {
      const failures = Array.from({ length: 3 }, () => ({ payloadDiff: { fetched: 0, errors: 1 } }))
      const decision = await evaluateCircuitBreaker(makePayload(failures))
      expect(decision.open).toBe(false)
      expect(decision.consecutiveFailures).toBe(3)
    })
  })
})
