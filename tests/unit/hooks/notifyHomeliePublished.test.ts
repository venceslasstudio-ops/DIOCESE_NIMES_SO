/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-argument */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { PayloadRequest } from 'payload'

// ── Mocks (vi.hoisted) ───────────────────────────────────────────────────────
const mockDispatch = vi.hoisted(() => vi.fn().mockResolvedValue(undefined))

vi.mock('../../../lib/notifications/dispatcher', () => ({
  dispatch: mockDispatch,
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
    mockDispatch.mockClear()
  })

  it("ne déclenche pas dispatch si l'opération n'est pas create", async () => {
    const doc = makeHomelie()
    const args = makeArgs({ doc, operation: 'update' })

    notifyHomeliePublished(args as any)
    await new Promise((r) => setTimeout(r, 10))

    expect(mockDispatch).not.toHaveBeenCalled()
  })

  it('appelle dispatch avec collection homelies à la création', async () => {
    const doc = makeHomelie()
    const payloadMock = makePayload()
    const args = makeArgs({ doc, operation: 'create', payload: payloadMock })

    notifyHomeliePublished(args as any)
    await new Promise((r) => setTimeout(r, 10))

    expect(mockDispatch).toHaveBeenCalledOnce()
    expect(mockDispatch).toHaveBeenCalledWith(
      payloadMock,
      expect.objectContaining({ collection: 'homelies', operation: 'create' }),
    )
  })

  it('appelle dispatch même si paroisse est peuplée', async () => {
    const doc = makeHomelie({
      paroisse: { id: 1, slug: 'bethleem', nom: 'Bethléem' } as any,
    })
    const payloadMock = makePayload()
    const args = makeArgs({ doc, operation: 'create', payload: payloadMock })

    notifyHomeliePublished(args as any)
    await new Promise((r) => setTimeout(r, 10))

    expect(mockDispatch).toHaveBeenCalledOnce()
  })
})
