import { describe, it, expect, vi } from 'vitest'

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
    trace: vi.fn(),
    fatal: vi.fn(),
    child: vi.fn().mockReturnThis(),
  },
}))

import { shouldNotify, isInQuietHours } from './should-notify'
import type { NotificationType } from './notif-prefs-schema'
import type { Utilisateur } from '@/payload-types'

function makeUser(overrides: {
  notifPrefs?: unknown
  archived?: boolean
  paroisse?: string
}): Utilisateur {
  return {
    id: 1,
    supabase_uid: 'test-uuid',
    email: 'test@example.com',
    nom: 'Test User',
    role: 'utilisateur',
    archived: overrides.archived ?? false,
    notifPrefs: (overrides.notifPrefs ?? null) as Utilisateur['notifPrefs'],
    paroisse: overrides.paroisse
      ? ({
          id: 1,
          slug: overrides.paroisse,
          nom: overrides.paroisse,
        } as unknown as Utilisateur['paroisse'])
      : null,
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    collection: 'utilisateurs',
  }
}

const defaultV2Prefs = {
  version: 2,
  byType: {
    annonces: { push: true, email: false, inApp: true },
    homelies: { push: true, email: false, inApp: true },
    evenements: { push: true, email: false, inApp: true },
    missions: { push: true, email: false, inApp: true },
    intentions: { push: true, email: false, inApp: true },
    commentaires: { push: false, email: false, inApp: true },
    messages: { push: true, email: false, inApp: true },
    vieParoisse: { push: true, email: false, inApp: true },
  },
  byParoisse: { bethleem: { enabled: true } },
  digestEmail: { enabled: false, weekday: 'wednesday' },
  quietHours: { enabled: false, start: '22:00', end: '07:00', tz: 'Europe/Paris' },
}

describe('shouldNotify', () => {
  it.each([
    // Full matrice 8 types × 3 channels (defaults)
    ['annonces', 'push', true],
    ['annonces', 'email', false],
    ['annonces', 'inApp', true],
    ['homelies', 'push', true],
    ['homelies', 'email', false],
    ['homelies', 'inApp', true],
    ['evenements', 'push', true],
    ['evenements', 'email', false],
    ['evenements', 'inApp', true],
    ['missions', 'push', true],
    ['missions', 'email', false],
    ['missions', 'inApp', true],
    ['intentions', 'push', true],
    ['intentions', 'email', false],
    ['intentions', 'inApp', true],
    ['commentaires', 'push', false],
    ['commentaires', 'email', false],
    ['commentaires', 'inApp', true],
    ['messages', 'push', true],
    ['messages', 'email', false],
    ['messages', 'inApp', true],
    ['vieParoisse', 'push', true],
    ['vieParoisse', 'email', false],
    ['vieParoisse', 'inApp', true],
  ] as [NotificationType, 'push' | 'email' | 'inApp', boolean][])(
    'type=%s channel=%s → %s',
    (type, channel, expected) => {
      const user = makeUser({ notifPrefs: defaultV2Prefs })
      expect(shouldNotify(user, { type, channel, at: new Date() })).toBe(expected)
    },
  )

  it.each([
    ['push', false],
    ['email', false],
    ['inApp', false],
  ] as ['push' | 'email' | 'inApp', boolean][])(
    'archived users always false (channel=%s)',
    (channel) => {
      const user = makeUser({ notifPrefs: defaultV2Prefs, archived: true })
      expect(shouldNotify(user, { type: 'annonces', channel, at: new Date() })).toBe(false)
    },
  )

  it('returns false when paroisse is disabled', () => {
    const user = makeUser({
      notifPrefs: {
        ...defaultV2Prefs,
        byParoisse: { bethleem: { enabled: false } },
      },
    })
    expect(
      shouldNotify(user, {
        type: 'annonces',
        channel: 'push',
        paroisseSlug: 'bethleem',
        at: new Date(),
      }),
    ).toBe(false)
  })

  it('returns true when paroisse is enabled', () => {
    const user = makeUser({
      notifPrefs: {
        ...defaultV2Prefs,
        byParoisse: { bethleem: { enabled: true } },
      },
    })
    expect(
      shouldNotify(user, {
        type: 'annonces',
        channel: 'push',
        paroisseSlug: 'bethleem',
        at: new Date(),
      }),
    ).toBe(true)
  })

  it('paroisse filter applies to all channels', () => {
    const user = makeUser({
      notifPrefs: {
        ...defaultV2Prefs,
        byParoisse: { bethleem: { enabled: false } },
      },
    })
    expect(
      shouldNotify(user, {
        type: 'annonces',
        channel: 'push',
        paroisseSlug: 'bethleem',
        at: new Date(),
      }),
    ).toBe(false)
    expect(
      shouldNotify(user, {
        type: 'annonces',
        channel: 'email',
        paroisseSlug: 'bethleem',
        at: new Date(),
      }),
    ).toBe(false)
    expect(
      shouldNotify(user, {
        type: 'annonces',
        channel: 'inApp',
        paroisseSlug: 'bethleem',
        at: new Date(),
      }),
    ).toBe(false)
  })

  it('returns true when paroisseSlug is not in byParoisse (default allow)', () => {
    const user = makeUser({ notifPrefs: defaultV2Prefs })
    expect(
      shouldNotify(user, {
        type: 'annonces',
        channel: 'push',
        paroisseSlug: 'unknown-paroisse',
        at: new Date(),
      }),
    ).toBe(true)
  })

  it('returns true when paroisseSlug is null/undefined', () => {
    const user = makeUser({ notifPrefs: defaultV2Prefs })
    expect(shouldNotify(user, { type: 'annonces', channel: 'push', at: new Date() })).toBe(true)
  })

  it('respects quiet hours for push', () => {
    const user = makeUser({
      notifPrefs: {
        ...defaultV2Prefs,
        quietHours: { enabled: true, start: '22:00', end: '07:00', tz: 'Europe/Paris' },
      },
    })
    // 23:00 Paris → in quiet hours
    const duringQuiet = new Date('2024-01-15T22:00:00Z')
    expect(shouldNotify(user, { type: 'annonces', channel: 'push', at: duringQuiet })).toBe(false)
    // 12:00 Paris → not in quiet hours
    const duringDay = new Date('2024-01-15T11:00:00Z')
    expect(shouldNotify(user, { type: 'annonces', channel: 'push', at: duringDay })).toBe(true)
  })

  it('does not apply quiet hours to email or inApp', () => {
    const user = makeUser({
      notifPrefs: {
        ...defaultV2Prefs,
        quietHours: { enabled: true, start: '22:00', end: '07:00', tz: 'Europe/Paris' },
      },
    })
    const duringQuiet = new Date('2024-01-15T22:00:00Z')
    expect(shouldNotify(user, { type: 'annonces', channel: 'email', at: duringQuiet })).toBe(false) // email false by default
    expect(shouldNotify(user, { type: 'annonces', channel: 'inApp', at: duringQuiet })).toBe(true)
  })

  it('allows push outside quiet hours', () => {
    const user = makeUser({
      notifPrefs: {
        ...defaultV2Prefs,
        quietHours: { enabled: true, start: '22:00', end: '07:00', tz: 'Europe/Paris' },
      },
    })
    const duringDay = new Date('2024-01-15T12:00:00Z')
    expect(shouldNotify(user, { type: 'annonces', channel: 'push', at: duringDay })).toBe(true)
  })

  it('quiet hours respects email enabled', () => {
    const user = makeUser({
      notifPrefs: {
        ...defaultV2Prefs,
        byType: { ...defaultV2Prefs.byType, annonces: { push: true, email: true, inApp: true } },
        quietHours: { enabled: true, start: '22:00', end: '07:00', tz: 'Europe/Paris' },
      },
    })
    const duringQuiet = new Date('2024-01-15T22:00:00Z')
    // push blocked by quiet hours, email not blocked
    expect(shouldNotify(user, { type: 'annonces', channel: 'push', at: duringQuiet })).toBe(false)
    expect(shouldNotify(user, { type: 'annonces', channel: 'email', at: duringQuiet })).toBe(true)
    expect(shouldNotify(user, { type: 'annonces', channel: 'inApp', at: duringQuiet })).toBe(true)
  })

  it('migrates v1 prefs before checking', () => {
    const user = makeUser({ notifPrefs: { annonces: true, homelies: false } })
    expect(shouldNotify(user, { type: 'annonces', channel: 'push', at: new Date() })).toBe(true)
    expect(shouldNotify(user, { type: 'homelies', channel: 'push', at: new Date() })).toBe(false)
  })

  it('returns false for unknown notification type', () => {
    const user = makeUser({ notifPrefs: defaultV2Prefs })
    expect(
      shouldNotify(user, {
        type: 'moderation' as NotificationType,
        channel: 'push',
        at: new Date(),
      }),
    ).toBe(false)
  })

  it('returns false when inApp is explicitly disabled', () => {
    const user = makeUser({
      notifPrefs: {
        ...defaultV2Prefs,
        byType: { ...defaultV2Prefs.byType, annonces: { push: true, email: false, inApp: false } },
      },
    })
    expect(shouldNotify(user, { type: 'annonces', channel: 'inApp', at: new Date() })).toBe(false)
  })

  it('returns false when email is explicitly disabled even outside quiet hours', () => {
    const user = makeUser({
      notifPrefs: {
        ...defaultV2Prefs,
        byType: { ...defaultV2Prefs.byType, annonces: { push: true, email: false, inApp: true } },
      },
    })
    expect(shouldNotify(user, { type: 'annonces', channel: 'email', at: new Date() })).toBe(false)
  })
})

describe('isInQuietHours', () => {
  it('detects hours within range (no midnight overlap)', () => {
    const now = new Date('2024-01-15T12:00:00Z')
    expect(isInQuietHours(now, '10:00', '14:00', 'UTC')).toBe(true)
    expect(isInQuietHours(now, '14:00', '18:00', 'UTC')).toBe(false)
  })

  it('detects midnight overlap (22:00 → 07:00)', () => {
    // 23:00 UTC → in quiet
    const lateNight = new Date('2024-01-15T23:00:00Z')
    expect(isInQuietHours(lateNight, '22:00', '07:00', 'UTC')).toBe(true)
    // 06:00 UTC → in quiet
    const earlyMorning = new Date('2024-01-15T06:00:00Z')
    expect(isInQuietHours(earlyMorning, '22:00', '07:00', 'UTC')).toBe(true)
    // 12:00 UTC → not in quiet
    const midday = new Date('2024-01-15T12:00:00Z')
    expect(isInQuietHours(midday, '22:00', '07:00', 'UTC')).toBe(false)
  })

  it('respects timezone offset', () => {
    // 22:00 UTC = 23:00 Paris (UTC+1 en janvier)
    const parisLate = new Date('2024-01-15T22:00:00Z')
    // In Paris it's 23:00 → in quiet (22:00-07:00)
    expect(isInQuietHours(parisLate, '22:00', '07:00', 'Europe/Paris')).toBe(true)
  })

  it('handles exact boundary (start inclusive, end exclusive)', () => {
    const exactlyStart = new Date('2024-01-15T22:00:00Z')
    expect(isInQuietHours(exactlyStart, '22:00', '07:00', 'UTC')).toBe(true)

    const exactlyEnd = new Date('2024-01-15T07:00:00Z')
    expect(isInQuietHours(exactlyEnd, '22:00', '07:00', 'UTC')).toBe(false)
  })
})
