import { describe, it, expect, vi } from 'vitest'
import { getProfileSummary, getNotificationsSummary } from '@/lib/parametres/summaries'
import type { Paroisse } from '@/payload-types'

vi.mock('payload', () => ({
  getPayload: vi.fn(),
}))
vi.mock('@payload-config', () => ({ default: {} }))
vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn }))
vi.mock('server-only', () => ({}))

import { getPayload } from 'payload'
const mockPayload = getPayload as unknown as ReturnType<typeof vi.fn>

const paroisse: Paroisse = {
  id: 1,
  nom: 'Bethléem',
  slug: 'bethleem',
  couleur: '#7A9E7E',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
}

describe('Paramètres Hub Integration', () => {
  it('profile summary matches notification summary for same user', async () => {
    const user = {
      id: 1,
      supabase_uid: 'u1',
      email: 'a@b.fr',
      nom: 'Alice',
      role: 'utilisateur-verifie',
      photoUrl: 'https://example.com/p.jpg',
      paroisse,
      verifie: true,
      bio: 'Bio',
      notifPrefs: {
        version: 2,
        byType: { annonces: { push: true, email: false, inApp: true } },
        byParoisse: {},
        digestEmail: { enabled: true, weekday: 'wednesday' },
        quietHours: { enabled: false, start: '22:00', end: '07:00', tz: 'Europe/Paris' },
      },
      emailDigestOptIn: true,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      collection: 'utilisateurs',
    }

    mockPayload.mockResolvedValue({
      find: vi.fn().mockResolvedValue({ docs: [user] }),
    })

    const [profile, notifs] = await Promise.all([getProfileSummary(1), getNotificationsSummary(1)])

    expect(profile.isVerified).toBe(true)
    expect(profile.hasPhoto).toBe(true)
    expect(notifs.pushEnabled).toBe(true)
    expect(notifs.digestEnabled).toBe(true)
  })

  it('gracefully handles missing notifPrefs (uses defaults)', async () => {
    const user = {
      id: 2,
      supabase_uid: 'u2',
      email: 'b@b.fr',
      nom: 'Bob',
      role: 'utilisateur',
      photoUrl: null,
      paroisse: null,
      verifie: false,
      bio: null,
      notifPrefs: null,
      emailDigestOptIn: null,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      collection: 'utilisateurs',
    }

    mockPayload.mockResolvedValue({
      find: vi.fn().mockResolvedValue({ docs: [user] }),
    })

    const [profile, notifs] = await Promise.all([getProfileSummary(2), getNotificationsSummary(2)])

    expect(profile.isVerified).toBe(false)
    expect(profile.hasPhoto).toBe(false)
    // getDefaultNotifPrefs() enables push by default
    expect(notifs.pushEnabled).toBe(true)
    expect(notifs.digestEnabled).toBe(false)
    expect(notifs.activeTypes).toBeGreaterThanOrEqual(1)
  })
})
