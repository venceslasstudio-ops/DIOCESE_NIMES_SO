import { describe, expect, it, vi, beforeEach } from 'vitest'
import { type NextRequest } from 'next/server'

const mocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  getPayload: vi.fn(),
  checkKVRateLimit: vi.fn(),
  listNotifications: vi.fn(),
  countUnreadNotifications: vi.fn(),
  markNotificationRead: vi.fn(),
  markAllNotificationsRead: vi.fn(),
  loggerInfo: vi.fn(),
  loggerError: vi.fn(),
}))

vi.mock('@/lib/auth/getCurrentUser', () => ({
  getCurrentUser: mocks.getCurrentUser,
}))

vi.mock('payload', () => ({
  getPayload: mocks.getPayload,
  buildConfig: vi.fn(),
}))

vi.mock('@payload-config', () => ({ default: {} }))

vi.mock('@/lib/rate-limit/kv', () => ({
  checkKVRateLimit: mocks.checkKVRateLimit,
}))

vi.mock('@/lib/env', () => ({
  getEnv: vi.fn(() => ({
    NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
  })),
}))

vi.mock('@/lib/logger', () => ({
  logger: {
    info: mocks.loggerInfo,
    error: mocks.loggerError,
  },
}))

vi.mock('@/lib/notifications/queries', () => ({
  listNotifications: mocks.listNotifications,
  countUnreadNotifications: mocks.countUnreadNotifications,
  markNotificationRead: mocks.markNotificationRead,
  markAllNotificationsRead: mocks.markAllNotificationsRead,
}))

import { GET as listRoute } from '@/app/api/notifications/route'
import { GET as unreadCountRoute } from '@/app/api/notifications/unread-count/route'
import { POST as readAllRoute } from '@/app/api/notifications/read-all/route'
import { POST as readRoute } from '@/app/api/notifications/[id]/read/route'

function nextReq(url: string, init?: RequestInit): NextRequest {
  const req = new Request(url, init) as Request & { nextUrl: URL }
  req.nextUrl = new URL(url)
  return req as unknown as NextRequest
}

function user() {
  return { id: 7, email: 'user@example.com', role: 'utilisateur' }
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.getCurrentUser.mockResolvedValue(user())
  mocks.getPayload.mockResolvedValue({})
  mocks.checkKVRateLimit.mockResolvedValue({ allowed: true, retryAfterSeconds: 0, remaining: 4 })
})

describe('notifications API routes', () => {
  it('GET /api/notifications retourne une liste paginée filtrable', async () => {
    mocks.listNotifications.mockResolvedValue({
      items: [
        {
          id: 1,
          user: 7,
          type: 'annonce',
          title: 'Titre',
          url: '/annonces/test',
          read: false,
          createdAt: '2026-05-11T06:00:00.000Z',
          updatedAt: '2026-05-11T06:00:00.000Z',
        },
      ],
      unreadCount: 4,
      totalCount: 10,
    })

    const res = await listRoute(
      nextReq('http://localhost:3000/api/notifications?filter=unread&limit=1'),
    )
    const json = (await res.json()) as {
      items: unknown[]
      unreadCount: number
      totalCount: number
      nextCursor: string | null
    }

    expect(res.status).toBe(200)
    expect(json.items).toHaveLength(1)
    expect(json.unreadCount).toBe(4)
    expect(json.totalCount).toBe(10)
    expect(json.nextCursor).toBeTruthy()
    expect(mocks.listNotifications).toHaveBeenCalledWith(
      {},
      expect.objectContaining({ userId: 7, limit: 1, filter: 'unread' }),
    )
  })

  it('GET /api/notifications retourne 401 sans utilisateur', async () => {
    mocks.getCurrentUser.mockResolvedValue(null)

    const res = await listRoute(nextReq('http://localhost:3000/api/notifications'))
    expect(res.status).toBe(401)
  })

  it('GET /api/notifications/unread-count plafonne le compteur à 99+', async () => {
    mocks.countUnreadNotifications.mockResolvedValue(123)

    const res = await unreadCountRoute()
    const json = (await res.json()) as { unreadCount: number; plus: boolean }

    expect(res.status).toBe(200)
    expect(json).toEqual({ unreadCount: 99, plus: true })
  })

  it('POST /api/notifications/read-all exige une Origin valide', async () => {
    const res = await readAllRoute(
      nextReq('http://localhost:3000/api/notifications/read-all', {
        method: 'POST',
        headers: { Origin: 'https://evil.example' },
      }),
    )

    expect(res.status).toBe(403)
    expect(mocks.markAllNotificationsRead).not.toHaveBeenCalled()
  })

  it('POST /api/notifications/read-all marque toutes les notifications lues', async () => {
    mocks.markAllNotificationsRead.mockResolvedValue(3)

    const res = await readAllRoute(
      nextReq('http://localhost:3000/api/notifications/read-all', {
        method: 'POST',
        headers: { Origin: 'http://localhost:3000' },
      }),
    )
    const json = (await res.json()) as { ok: boolean; count: number }

    expect(res.status).toBe(200)
    expect(json).toEqual({ ok: true, count: 3 })
    expect(mocks.markAllNotificationsRead).toHaveBeenCalledWith({}, 7)
  })

  it('POST /api/notifications/read-all retourne 429 si rate-limit dépassé', async () => {
    mocks.checkKVRateLimit.mockResolvedValue({
      allowed: false,
      retryAfterSeconds: 12,
      remaining: 0,
    })

    const res = await readAllRoute(
      nextReq('http://localhost:3000/api/notifications/read-all', {
        method: 'POST',
        headers: { Origin: 'http://localhost:3000' },
      }),
    )

    expect(res.status).toBe(429)
    expect(res.headers.get('Retry-After')).toBe('12')
  })

  it('POST /api/notifications/[id]/read marque une notification propriétaire lue', async () => {
    mocks.markNotificationRead.mockResolvedValue('updated')

    const res = await readRoute(
      nextReq('http://localhost:3000/api/notifications/1/read', {
        method: 'POST',
        headers: { Origin: 'http://localhost:3000' },
      }),
      { params: Promise.resolve({ id: '1' }) },
    )
    const json = (await res.json()) as { ok: boolean }

    expect(res.status).toBe(200)
    expect(json.ok).toBe(true)
    expect(mocks.markNotificationRead).toHaveBeenCalledWith({}, { userId: 7, notificationId: 1 })
  })

  it('POST /api/notifications/[id]/read distingue forbidden et not-found', async () => {
    mocks.markNotificationRead.mockResolvedValueOnce('forbidden')
    const forbidden = await readRoute(
      nextReq('http://localhost:3000/api/notifications/8/read', {
        method: 'POST',
        headers: { Origin: 'http://localhost:3000' },
      }),
      { params: Promise.resolve({ id: '8' }) },
    )

    mocks.markNotificationRead.mockResolvedValueOnce('not-found')
    const notFound = await readRoute(
      nextReq('http://localhost:3000/api/notifications/99/read', {
        method: 'POST',
        headers: { Origin: 'http://localhost:3000' },
      }),
      { params: Promise.resolve({ id: '99' }) },
    )

    expect(forbidden.status).toBe(403)
    expect(notFound.status).toBe(404)
  })
})
