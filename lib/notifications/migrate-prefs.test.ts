import { describe, it, expect, vi } from 'vitest'

const mockLogger = vi.hoisted(() => ({
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
  debug: vi.fn(),
}))

vi.mock('@/lib/logger', () => ({
  logger: mockLogger,
}))

import { migratePrefsV1toV2, safeMigratePrefs } from './migrate-prefs'
import type { NotifPrefs } from './notif-prefs-schema'

describe('migratePrefsV1toV2', () => {
  it('returns v2 as-is if already v2', () => {
    const v2: NotifPrefs = {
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
    expect(migratePrefsV1toV2(v2)).toEqual(v2)
  })

  it('migrates v1 flat structure to v2', () => {
    const v1 = {
      annonces: true,
      homelies: false,
      evenements: true,
      communaute: true,
      benevolat: false,
    }
    const result = migratePrefsV1toV2(v1)
    expect(result.version).toBe(2)
    expect(result.byType.annonces.push).toBe(true)
    expect(result.byType.homelies.push).toBe(false)
    expect(result.byType.evenements.push).toBe(true)
    expect(result.byType.vieParoisse.push).toBe(true)
    expect(result.byType.missions.push).toBe(false)
    expect(result.byType.intentions.push).toBe(false)
    expect(result.byType.commentaires.push).toBe(false)
    expect(result.byType.messages.push).toBe(true)
  })

  it('sets email false and inApp true for all types after migration', () => {
    const v1 = { annonces: true }
    const result = migratePrefsV1toV2(v1)
    for (const type of Object.keys(result.byType) as (keyof NotifPrefs['byType'])[]) {
      expect(result.byType[type].email).toBe(false)
      expect(result.byType[type].inApp).toBe(true)
    }
  })

  it('returns defaults for null input', () => {
    const result = migratePrefsV1toV2(null)
    expect(result.version).toBe(2)
    expect(result.byType.annonces.push).toBe(false)
  })

  it('returns defaults for undefined input', () => {
    const result = migratePrefsV1toV2(undefined)
    expect(result.version).toBe(2)
  })

  it('preserves paroisseSlug in byParoisse when provided', () => {
    const result = migratePrefsV1toV2({}, 'bethleem')
    expect(result.byParoisse).toEqual({ bethleem: { enabled: true } })
  })
})

describe('safeMigratePrefs', () => {
  it('returns v2 directly for valid v2 input', () => {
    const v2 = migratePrefsV1toV2({})
    expect(safeMigratePrefs(v2)).toEqual(v2)
  })

  it('returns defaults and logs warn on corrupt v2 data', () => {
    vi.clearAllMocks()
    // v2 object avec byType vide → échoue la validation Zod
    const corrupt = { version: 2, byType: {} }
    const result = safeMigratePrefs(corrupt, 42)
    expect(result.version).toBe(2)
    expect(result.byType.annonces.push).toBe(true)
    expect(mockLogger.warn).toHaveBeenCalledOnce()
    expect(mockLogger.warn).toHaveBeenCalledWith(
      expect.objectContaining({ op: 'prefs.migrate_failed', userId: 42 }),
      expect.any(String),
    )
  })
})
