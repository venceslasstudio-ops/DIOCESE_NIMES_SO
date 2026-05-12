import { describe, it, expect, vi } from 'vitest'
import {
  getProfileSummary,
  getNotificationsSummary,
  getAppearanceSummary,
  getCalendarsSummary,
  getPrivacySummary,
} from '@/lib/parametres/summaries'
import type { CalendarsSummary, PrivacySummary } from '@/lib/parametres/summaries'
import type { Utilisateur, Paroisse } from '@/payload-types'

vi.mock('payload', () => ({
  getPayload: vi.fn(),
}))

vi.mock('@payload-config', () => ({
  default: {},
}))

vi.mock('next/cache', () => ({
  unstable_cache: (fn: unknown) => fn,
}))

vi.mock('server-only', () => ({}))

import { getPayload } from 'payload'

const mockPayload = getPayload as unknown as ReturnType<typeof vi.fn>

function mockUser(overrides: Partial<Utilisateur> = {}): Utilisateur {
  return {
    id: 1,
    supabase_uid: 'uuid-test',
    email: 'test@example.com',
    nom: 'Test User',
    role: 'utilisateur',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    collection: 'utilisateurs',
    ...overrides,
  }
}

const paroisse: Paroisse = {
  id: 1,
  nom: 'Bethléem',
  slug: 'bethleem',
  couleur: '#7A9E7E',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
}

describe('getProfileSummary', () => {
  it('returns profile data for a user with photo and paroisse', async () => {
    mockPayload.mockResolvedValueOnce({
      find: vi.fn().mockResolvedValue({
        docs: [
          mockUser({
            photoUrl: 'https://example.com/photo.jpg',
            paroisse,
            verifie: true,
            bio: 'Hello',
          }),
        ],
      }),
    })

    const result = await getProfileSummary(1)
    expect(result).toEqual({
      hasPhoto: true,
      isVerified: true,
      paroisseNom: 'Bethléem',
      bioLength: 5,
    })
  })

  it('returns defaults for a user with no photo and no paroisse', async () => {
    mockPayload.mockResolvedValueOnce({
      find: vi.fn().mockResolvedValue({
        docs: [mockUser({ photoUrl: null, photoSaintSlug: null, paroisse: null, verifie: false })],
      }),
    })

    const result = await getProfileSummary(1)
    expect(result).toEqual({ hasPhoto: false, isVerified: false, paroisseNom: null, bioLength: 0 })
  })

  it('returns defaults when user not found', async () => {
    mockPayload.mockResolvedValueOnce({
      find: vi.fn().mockResolvedValue({ docs: [] }),
    })

    const result = await getProfileSummary(1)
    expect(result).toEqual({ hasPhoto: false, isVerified: false, paroisseNom: null, bioLength: 0 })
  })
})

describe('getNotificationsSummary', () => {
  it('returns push enabled and digest enabled when both are on', async () => {
    mockPayload.mockResolvedValueOnce({
      find: vi.fn().mockResolvedValue({
        docs: [
          mockUser({
            notifPrefs: {
              version: 2,
              byType: { annonces: { push: true, email: false, inApp: true } },
              byParoisse: {},
              digestEmail: { enabled: true, weekday: 'wednesday' },
              quietHours: { enabled: false, start: '22:00', end: '07:00', tz: 'Europe/Paris' },
            },
          }),
        ],
      }),
    })

    const result = await getNotificationsSummary(1)
    expect(result.pushEnabled).toBe(true)
    expect(result.digestEnabled).toBe(true)
    expect(result.activeTypes).toBeGreaterThanOrEqual(1)
  })

  it('returns defaults when user has no prefs and no digest opt-in', async () => {
    mockPayload.mockResolvedValueOnce({
      find: vi.fn().mockResolvedValue({
        docs: [mockUser({ notifPrefs: null, emailDigestOptIn: false })],
      }),
    })

    const result = await getNotificationsSummary(1)
    // getDefaultNotifPrefs() enables push by default → pushEnabled = true
    expect(result.pushEnabled).toBe(true)
    expect(result.digestEnabled).toBe(false)
    expect(result.activeTypes).toBeGreaterThanOrEqual(1)
  })

  it('returns all disabled when user has empty byType and no digest', async () => {
    mockPayload.mockResolvedValueOnce({
      find: vi.fn().mockResolvedValue({
        docs: [
          mockUser({
            notifPrefs: {
              version: 2,
              byType: {},
              byParoisse: {},
              digestEmail: { enabled: false, weekday: 'wednesday' },
              quietHours: { enabled: false, start: '22:00', end: '07:00', tz: 'Europe/Paris' },
            },
            emailDigestOptIn: false,
          }),
        ],
      }),
    })

    const result = await getNotificationsSummary(1)
    expect(result.pushEnabled).toBe(false)
    expect(result.digestEnabled).toBe(false)
    expect(result.activeTypes).toBe(0)
  })
})

describe('getAppearanceSummary', () => {
  it('returns defaults when user not found', async () => {
    mockPayload.mockResolvedValueOnce({
      find: vi.fn().mockResolvedValue({ docs: [] }),
    })

    const result = await getAppearanceSummary(1)
    expect(result).toEqual({ theme: 'auto', textSize: 16 })
  })

  it('returns defaults when appearancePrefs is null', async () => {
    mockPayload.mockResolvedValueOnce({
      find: vi.fn().mockResolvedValue({
        docs: [mockUser({ appearancePrefs: null })],
      }),
    })

    const result = await getAppearanceSummary(1)
    expect(result).toEqual({ theme: 'auto', textSize: 16 })
  })

  it('returns saved theme and textSize when present', async () => {
    mockPayload.mockResolvedValueOnce({
      find: vi.fn().mockResolvedValue({
        docs: [
          mockUser({
            appearancePrefs: {
              theme: 'dark',
              textSize: 18,
              reducedMotion: false,
              density: 'comfortable',
            },
          }),
        ],
      }),
    })

    const result = await getAppearanceSummary(1)
    expect(result.theme).toBe('dark')
    expect(result.textSize).toBe(18)
  })
})

describe('getCalendarsSummary', () => {
  it('returns 0 subscribed calendars as default', async () => {
    const result: CalendarsSummary = await getCalendarsSummary(1)
    expect(result).toEqual({ subscribedCount: 0 })
  })

  it('returns 0 for any userId (placeholder)', async () => {
    const result: CalendarsSummary = await getCalendarsSummary(999)
    expect(result).toEqual({ subscribedCount: 0 })
  })

  it('returns number type for subscribedCount', async () => {
    const result: CalendarsSummary = await getCalendarsSummary(1)
    expect(typeof result.subscribedCount).toBe('number')
  })
})

describe('getPrivacySummary', () => {
  it('returns default privacy values', async () => {
    const result: PrivacySummary = await getPrivacySummary(1)
    expect(result).toEqual({ profileVisibility: 'paroisse', receiveMessages: true })
  })

  it('returns same defaults for any userId (placeholder)', async () => {
    const result: PrivacySummary = await getPrivacySummary(999)
    expect(result.profileVisibility).toBe('paroisse')
    expect(result.receiveMessages).toBe(true)
  })

  it('returns string and boolean types', async () => {
    const result: PrivacySummary = await getPrivacySummary(1)
    expect(typeof result.profileVisibility).toBe('string')
    expect(typeof result.receiveMessages).toBe('boolean')
  })
})
