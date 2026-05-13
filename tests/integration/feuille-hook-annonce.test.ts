/**
 * Story 8.2 — Hook afterChange sur Annonces déclenche régénération
 *
 * Vérifie que le hook extrait la paroisse et la semaine correctement
 * et appelle enqueueFeuilleRegeneration.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
}))

vi.mock('@/lib/feuille-paroissiale/enqueue-regeneration', () => ({
  enqueueFeuilleRegeneration: vi.fn(),
  getWeekStartFromDate: vi.fn((d: Date) => {
    const day = d.getDay()
    const diff = d.getDate() - day + (day === 0 ? -6 : 1)
    const monday = new Date(d)
    monday.setDate(diff)
    monday.setHours(0, 0, 0, 0)
    return monday
  }),
}))

// Le hook appelle getPayload dynamiquement — on mocke le module payload
// et @payload-config pour éviter une connexion DB réelle.
vi.mock('payload', () => ({
  getPayload: vi.fn(async () => ({
    findByID: vi.fn(async () => ({ id: 1, slug: 'bethleem' })),
  })),
}))

vi.mock('@payload-config', () => ({
  default: {},
}))

import { feuilleHookAnnonces } from '@/hooks/feuille/annonces-after-change'
import { enqueueFeuilleRegeneration } from '@/lib/feuille-paroissiale/enqueue-regeneration'

describe('feuilleHookAnnonces', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('extrait paroisse et semaine et enqueue la régénération', async () => {
    const doc = {
      id: 'annonce-1',
      paroisse: { id: 1, slug: 'bethleem' },
      publishedAt: '2024-01-10T12:00:00.000Z',
    }

    feuilleHookAnnonces({
      doc,
      req: {} as never,
      operation: 'create',
      previousDoc: null,
      context: {},
      data: {} as never,
      collection: {} as never,
    })

    // Le hook est async fire-and-forget ; on attend que la chaîne se résolve
    await new Promise((r) => setTimeout(r, 100))

    expect(enqueueFeuilleRegeneration).toHaveBeenCalledTimes(1)
    const call = vi.mocked(enqueueFeuilleRegeneration).mock.calls[0]![0]
    expect(call.paroisseSlug).toBe('bethleem')
    expect(call.source).toBe('annonce')
    expect(call.triggerDocId).toBe('annonce-1')
    expect(call.weekStart).toBeInstanceOf(Date)
  })

  it('ne fait rien si pas de paroisse', async () => {
    const doc = { id: 'annonce-2' }

    feuilleHookAnnonces({
      doc,
      req: {} as never,
      operation: 'create',
      previousDoc: null,
      context: {},
      data: {} as never,
      collection: {} as never,
    })
    await new Promise((r) => setTimeout(r, 100))

    expect(enqueueFeuilleRegeneration).not.toHaveBeenCalled()
  })
})
