import { describe, expect, it, vi, beforeEach } from 'vitest'
import type { BasePayload } from 'payload'
import type { Notification } from '@/payload-types'

// ─── Mocks ─────────────────────────────────────────────────────────────────

const mockLoggerInfo = vi.hoisted(() => vi.fn())
const mockShouldNotify = vi.hoisted(() => vi.fn().mockReturnValue(true))

vi.mock('@/lib/logger', () => ({
  logger: { info: mockLoggerInfo, error: vi.fn(), warn: vi.fn() },
}))

vi.mock('@/lib/notifications/should-notify', () => ({
  shouldNotify: mockShouldNotify,
}))

import { upsertOrIncrementNotification } from '@/lib/notifications/create-notification'

// ─── Helpers ───────────────────────────────────────────────────────────────

function makeNotification(overrides?: Partial<Notification>): Notification {
  return {
    id: 100,
    user: 1,
    type: 'annonce',
    title: 'Test',
    url: '/test',
    read: false,
    groupKey: 'annonce-bethleem',
    meta: { groupCount: 1 },
    updatedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    ...overrides,
  }
}

function makePayload(
  findDocs: Notification[] = [],
  updateFn = vi.fn().mockResolvedValue({}),
  createFn = vi.fn(),
) {
  return {
    find: vi.fn().mockResolvedValue({ docs: findDocs }),
    create: createFn.mockResolvedValue(makeNotification()),
    update: updateFn,
    findByID: vi.fn().mockResolvedValue({}),
  } as unknown as BasePayload
}

const baseInput = {
  userId: 1,
  type: 'annonce' as const,
  title: 'Nouvelle annonce',
  url: '/communaute/annonces/test',
  groupKey: 'annonce-bethleem',
  meta: { paroisseSlug: 'bethleem' },
}

// ─── Tests ─────────────────────────────────────────────────────────────────

describe('upsertOrIncrementNotification()', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockShouldNotify.mockReturnValue(true)
  })

  it('crée une nouvelle notif si aucune récente avec ce groupKey', async () => {
    const createFn = vi.fn().mockResolvedValue(makeNotification())
    const payload = makePayload([], vi.fn(), createFn)

    const result = await upsertOrIncrementNotification(payload, baseInput)

    expect(createFn).toHaveBeenCalledTimes(1)
    expect(result?.id).toBe(100)
  })

  it('incrémente groupCount si notif récente non-lue existe', async () => {
    const existing = makeNotification({ meta: { groupCount: 1 } })
    const updateFn = vi.fn().mockResolvedValue({})
    const payload = makePayload([existing], updateFn)

    await upsertOrIncrementNotification(payload, baseInput)

    expect(updateFn).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'notifications',
        id: 100,
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        data: { meta: expect.objectContaining({ groupCount: 2 }) },
      }),
    )
    // Pas de création
    const calls = (payload.create as ReturnType<typeof vi.fn>).mock.calls
    expect(calls).toHaveLength(0)
  })

  it('incrémente à 3 si groupCount était 2', async () => {
    const existing = makeNotification({ meta: { groupCount: 2 } })
    const updateFn = vi.fn().mockResolvedValue({})
    const payload = makePayload([existing], updateFn)

    await upsertOrIncrementNotification(payload, baseInput)

    expect(updateFn).toHaveBeenCalledWith(
      expect.objectContaining({
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        data: { meta: expect.objectContaining({ groupCount: 3 }) },
      }),
    )
  })

  it('crée une nouvelle notif si notif récente a été lue (query filtre read=false)', async () => {
    // Le mock find retourne [] — la notif lue n'est pas retournée par la query
    const createFn = vi.fn().mockResolvedValue(makeNotification())
    const payload = makePayload([], vi.fn(), createFn)

    await upsertOrIncrementNotification(payload, baseInput)

    expect(createFn).toHaveBeenCalledTimes(1)
  })

  it('log notification.grouped quand incrémentée', async () => {
    const existing = makeNotification({ meta: { groupCount: 1 } })
    const payload = makePayload([existing])

    await upsertOrIncrementNotification(payload, baseInput)

    expect(mockLoggerInfo).toHaveBeenCalledWith(
      expect.objectContaining({ groupCount: 2 }),
      'notification.grouped',
    )
  })

  it('crée une nouvelle notif si la notif existante est > 60min (hors fenêtre de groupage)', async () => {
    // La query find retourne [] car la notif vieille de >60min est filtrée par createdAt > now-60min
    // dans la clause WHERE de upsertOrIncrement. On simule en retournant un tableau vide.
    const updateFn = vi.fn()
    const payload = makePayload([], updateFn)

    await upsertOrIncrementNotification(payload, baseInput)

    // Doit créer une nouvelle notif (payload.create appelé), pas incrémenter (update non appelé)
    expect(updateFn).not.toHaveBeenCalled()
    expect((payload.create as ReturnType<typeof vi.fn>).mock.calls).toHaveLength(1)
  })
})
