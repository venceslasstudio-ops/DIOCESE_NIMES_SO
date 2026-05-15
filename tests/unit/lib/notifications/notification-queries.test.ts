import { describe, expect, it, vi, beforeEach } from 'vitest'
import type { BasePayload } from 'payload'

import {
  countUnreadNotifications,
  cleanupOldNotifications,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/lib/notifications/queries'

function makePayload(query = vi.fn()) {
  return {
    db: {
      pool: {
        query,
      },
    },
  } as unknown as BasePayload
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('notification queries', () => {
  it('liste les notifications avec cursor stable et compteurs', async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce({
        rows: [
          {
            id: 2,
            user_id: 7,
            type: 'annonce',
            title: 'Titre',
            body: null,
            url: '/annonces/test',
            image_url: null,
            read: false,
            read_at: null,
            group_key: 'annonce-bethleem-1',
            meta: { refId: 1 },
            delivered_via: null,
            updated_at: new Date('2026-05-11T06:00:00.000Z'),
            created_at: new Date('2026-05-11T06:00:00.000Z'),
          },
        ],
      })
      .mockResolvedValueOnce({ rows: [{ count: '10' }] })
      .mockResolvedValueOnce({ rows: [{ count: '3' }] })
    const payload = makePayload(query)

    const result = await listNotifications(payload, {
      userId: 7,
      limit: 20,
      filter: 'unread',
      cursor: { createdAt: '2026-05-11T06:01:00.000Z', id: 5 },
    })

    expect(result.items[0]?.id).toBe(2)
    expect(result.items[0]?.createdAt).toBe('2026-05-11T06:00:00.000Z')
    expect(result.totalCount).toBe(10)
    expect(result.unreadCount).toBe(3)
    expect(query).toHaveBeenCalledTimes(3)
    expect(String(query.mock.calls[0]?.[0])).toContain('ORDER BY created_at DESC, id DESC')
    expect(query.mock.calls[0]?.[1]).toEqual([7, false, '2026-05-11T06:01:00.000Z', 5, 20])
  })

  it('compte les notifications non lues', async () => {
    const query = vi.fn().mockResolvedValueOnce({ rows: [{ count: '42' }] })
    const payload = makePayload(query)

    await expect(countUnreadNotifications(payload, 7)).resolves.toBe(42)
    expect(query.mock.calls[0]?.[1]).toEqual([7])
  })

  it('marque une notification comme lue pour son propriétaire uniquement', async () => {
    const query = vi.fn().mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 1, read: true }] })
    const payload = makePayload(query)

    await expect(markNotificationRead(payload, { userId: 7, notificationId: 1 })).resolves.toBe(
      'updated',
    )
    expect(String(query.mock.calls[0]?.[0])).toContain(
      'WHERE id = $1 AND user_id = $2 AND read = false',
    )
  })

  it('retourne forbidden si une notification existe pour un autre user', async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce({ rowCount: 0, rows: [] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ user_id: 8, read: false }] })
    const payload = makePayload(query)

    await expect(markNotificationRead(payload, { userId: 7, notificationId: 1 })).resolves.toBe(
      'forbidden',
    )
  })

  it('marque toutes les notifications non lues en une requête atomique', async () => {
    const query = vi.fn().mockResolvedValueOnce({ rowCount: 12, rows: [] })
    const payload = makePayload(query)

    await expect(markAllNotificationsRead(payload, 7)).resolves.toBe(12)
    expect(String(query.mock.calls[0]?.[0])).toContain('UPDATE notifications')
    expect(String(query.mock.calls[0]?.[0])).toContain('WHERE user_id = $1 AND read = false')
  })

  it('nettoie les notifications anciennes par batch borné', async () => {
    const query = vi.fn().mockResolvedValueOnce({ rowCount: 4, rows: [] })
    const payload = makePayload(query)

    await expect(
      cleanupOldNotifications(payload, {
        readCutoff: '2026-04-11T00:00:00.000Z',
        unreadCutoff: '2026-02-11T00:00:00.000Z',
        limit: 5000,
      }),
    ).resolves.toBe(4)
    expect(String(query.mock.calls[0]?.[0])).toContain('WITH doomed AS')
    expect(query.mock.calls[0]?.[1]).toEqual([
      '2026-04-11T00:00:00.000Z',
      '2026-02-11T00:00:00.000Z',
      5000,
    ])
  })
})
