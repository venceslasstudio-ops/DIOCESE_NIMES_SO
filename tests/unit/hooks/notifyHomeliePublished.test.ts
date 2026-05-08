/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-argument */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { PayloadRequest } from 'payload'

// ── Mocks (vi.hoisted) ───────────────────────────────────────────────────────
const mockEnqueueNotification = vi.hoisted(() => vi.fn().mockResolvedValue(undefined))

vi.mock('../../../lib/notifications/notification-queue', () => ({
  enqueueNotification: mockEnqueueNotification,
}))

vi.mock('../../../lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
}))

// ── Import après mocks ────────────────────────────────────────────────────────
import { notifyHomeliePublished } from '../../../hooks/notifyHomeliePublished'
import type { Homelie } from '@/payload-types'

// ── Helpers ───────────────────────────────────────────────────────────────────
function makeHomelie(overrides: Partial<Homelie> = {}): Homelie {
  return {
    id: 101,
    titre: 'Homélie du dimanche',
    slug: 'homelie-du-dimanche',
    pretre: 'Père Jean',
    paroisse: 1, // ID
    date: '2026-05-08T10:00:00.000Z',
    audio: 201,
    updatedAt: '2026-05-08T10:00:00.000Z',
    createdAt: '2026-05-08T09:00:00.000Z',
    ...overrides,
  }
}

const mockParoisseDoc = { id: 1, slug: 'bethleem' }

const mockLogger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() }

function makePayload({
  findByIDResult = mockParoisseDoc,
}: {
  findByIDResult?: unknown
} = {}) {
  return {
    logger: mockLogger,
    findByID: vi.fn().mockResolvedValue(findByIDResult),
  }
}

function makeArgs({
  doc,
  operation = 'create',
  payload,
}: {
  doc: Homelie
  operation?: 'create' | 'update' | 'delete'
  payload?: ReturnType<typeof makePayload>
}) {
  return {
    doc,
    req: { payload: payload ?? makePayload() } as unknown as PayloadRequest,
    collection: {} as any,
    context: {} as any,
    operation,
  }
}

// ── Tests ─────────────────────────────────────────────────────────────────────
describe('notifyHomeliePublished hook', () => {
  beforeEach(() => {
    mockEnqueueNotification.mockClear()
  })

  it("ne déclenche pas enqueueNotification si l'opération n'est pas create", async () => {
    const doc = makeHomelie()
    const args = makeArgs({ doc, operation: 'update' })

    await notifyHomeliePublished(args as any)
    await new Promise((r) => setTimeout(r, 10))

    expect(mockEnqueueNotification).not.toHaveBeenCalled()
  })

  it('appelle enqueueNotification avec le payload exact quand relation est ID (AC-4, AC-5)', async () => {
    const doc = makeHomelie()
    const payloadMock = makePayload()
    const args = makeArgs({ doc, operation: 'create', payload: payloadMock })

    await notifyHomeliePublished(args as any)
    await new Promise((r) => setTimeout(r, 10)) // Wait for fire-and-forget

    expect(payloadMock.findByID).toHaveBeenCalledWith({
      collection: 'paroisses',
      id: 1,
      depth: 0,
    })

    expect(mockEnqueueNotification).toHaveBeenCalledOnce()
    expect(mockEnqueueNotification).toHaveBeenCalledWith({
      type: 'homelie',
      title: 'Nouvelle homélie',
      body: "L'homélie est disponible.",
      url: '/prier/homelies/homelie-du-dimanche',
      targetParoisses: ['bethleem'],
    })
  })

  it('appelle enqueueNotification sans findByID si paroisse est peuplée', async () => {
    const doc = makeHomelie({
      paroisse: {
        id: 1,
        slug: 'bethleem',
        nom: 'Bethléem',
        // autres champs de Paroiss
      } as any,
    })
    const payloadMock = makePayload()
    const args = makeArgs({ doc, operation: 'create', payload: payloadMock })

    await notifyHomeliePublished(args as any)
    await new Promise((r) => setTimeout(r, 10)) // Wait for fire-and-forget

    expect(payloadMock.findByID).not.toHaveBeenCalled()
    expect(mockEnqueueNotification).toHaveBeenCalledOnce()
    expect(mockEnqueueNotification).toHaveBeenCalledWith({
      type: 'homelie',
      title: 'Nouvelle homélie',
      body: "L'homélie est disponible.",
      url: '/prier/homelies/homelie-du-dimanche',
      targetParoisses: ['bethleem'],
    })
  })
})
