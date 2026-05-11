import { describe, expect, it, vi, beforeEach } from 'vitest'
import type { BasePayload } from 'payload'

const mockLoggerInfo = vi.hoisted(() => vi.fn())
const mockShouldNotify = vi.hoisted(() => vi.fn().mockReturnValue(true))

vi.mock('@/lib/logger', () => ({
  logger: {
    info: mockLoggerInfo,
  },
}))

vi.mock('@/lib/notifications/should-notify', () => ({
  shouldNotify: mockShouldNotify,
}))

import { createNotification } from '@/lib/notifications/create-notification'

interface CreateCall {
  collection: 'notifications'
  context: { systemCreate: true }
  data: Record<string, unknown>
}

function makeUser(overrides?: { inAppDisabled?: boolean }) {
  return {
    id: 1,
    supabase_uid: 'test-uuid',
    email: 'test@example.com',
    nom: 'Test',
    role: 'utilisateur',
    archived: false,
    notifPrefs: {
      version: 2,
      byType: {
        annonces: { push: true, email: false, inApp: !overrides?.inAppDisabled },
        homelies: { push: true, email: false, inApp: true },
        evenements: { push: true, email: false, inApp: true },
        missions: { push: true, email: false, inApp: true },
        intentions: { push: true, email: false, inApp: true },
        commentaires: { push: false, email: false, inApp: true },
        messages: { push: true, email: false, inApp: true },
        vieParoisse: { push: true, email: false, inApp: true },
      },
      byParoisse: {},
      digestEmail: { enabled: false, weekday: 'wednesday' },
      quietHours: { enabled: false, start: '22:00', end: '07:00', tz: 'Europe/Paris' },
    },
    paroisse: null,
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    collection: 'utilisateurs',
  }
}

function makePayload(user?: ReturnType<typeof makeUser>) {
  return {
    find: vi.fn().mockResolvedValue({
      docs: user ? [user] : [],
    }),
    create: vi.fn().mockImplementation((args: { data: Record<string, unknown> }) =>
      Promise.resolve({
        id: 123,
        updatedAt: '2026-05-11T06:00:00.000Z',
        createdAt: '2026-05-11T06:00:00.000Z',
        ...args.data,
      }),
    ),
  } as unknown as BasePayload
}

beforeEach(() => {
  vi.clearAllMocks()
  mockShouldNotify.mockReturnValue(true)
})

describe('createNotification', () => {
  it('crée une notification système avec groupKey calculé', async () => {
    const payload = makePayload(makeUser())

    const result = await createNotification(payload, {
      userId: 7,
      type: 'annonce',
      title: 'Nouvelle annonce',
      body: 'Corps',
      url: '/annonces/test',
      meta: { paroisseSlug: 'bethleem', refId: 42 },
    })

    const calls = (payload.create as unknown as { mock: { calls: [CreateCall][] } }).mock.calls
    const call = calls[0]?.[0]
    expect(call?.collection).toBe('notifications')
    expect(call?.context).toEqual({ systemCreate: true })
    expect(call?.data).toMatchObject({
      user: 7,
      type: 'annonce',
      read: false,
      groupKey: 'annonce-bethleem-42',
    })
    expect(result!.id).toBe(123)
    expect(mockLoggerInfo).toHaveBeenCalledOnce()
  })

  it('tronque title à 80 caractères et body à 200 caractères', async () => {
    const payload = makePayload(makeUser())
    const title = 'T'.repeat(100)
    const body = 'B'.repeat(250)

    await createNotification(payload, {
      userId: 1,
      type: 'systeme',
      title,
      body,
      url: '/notifications',
    })

    const call = (payload.create as ReturnType<typeof vi.fn>).mock.calls[0]?.[0] as {
      data: { title: string; body: string }
    }
    expect(call.data.title).toHaveLength(80)
    expect(call.data.title.endsWith('…')).toBe(true)
    expect(call.data.body).toHaveLength(200)
    expect(call.data.body.endsWith('…')).toBe(true)
  })

  it('rejette les URLs absolues', async () => {
    const payload = makePayload(makeUser())

    await expect(
      createNotification(payload, {
        userId: 1,
        type: 'message',
        title: 'Message',
        url: 'https://example.com/messages/1',
      }),
    ).rejects.toThrow("Notification url doit commencer par '/'")
  })

  it('ne crée pas la notif in-app si shouldNotify renvoie false', async () => {
    mockShouldNotify.mockReturnValue(false)
    const payload = makePayload(makeUser({ inAppDisabled: true }))

    const result = await createNotification(payload, {
      userId: 1,
      type: 'annonce',
      title: 'Nouvelle annonce',
      url: '/annonces/test',
    })

    expect(payload.create).not.toHaveBeenCalled()
    expect(result).toBeNull()
    expect(mockLoggerInfo).toHaveBeenCalledWith(
      expect.objectContaining({ op: 'notification.skipped_inapp' }),
      expect.any(String),
    )
  })
})
