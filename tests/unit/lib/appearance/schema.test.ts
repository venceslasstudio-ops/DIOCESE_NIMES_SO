import { describe, it, expect } from 'vitest'
import {
  appearancePrefsSchema,
  patchAppearancePrefsSchema,
  migrateAppearancePrefs,
  APPEARANCE_DEFAULTS,
} from '@/lib/appearance/schema'

describe('appearancePrefsSchema', () => {
  it('validates correct prefs', () => {
    const result = appearancePrefsSchema.safeParse(APPEARANCE_DEFAULTS)
    expect(result.success).toBe(true)
  })

  it('rejects invalid theme', () => {
    const result = appearancePrefsSchema.safeParse({ ...APPEARANCE_DEFAULTS, theme: 'sepia' })
    expect(result.success).toBe(false)
  })

  it('rejects invalid textSize', () => {
    const result = appearancePrefsSchema.safeParse({ ...APPEARANCE_DEFAULTS, textSize: 17 })
    expect(result.success).toBe(false)
  })

  it('rejects invalid density', () => {
    const result = appearancePrefsSchema.safeParse({ ...APPEARANCE_DEFAULTS, density: 'spacious' })
    expect(result.success).toBe(false)
  })

  it('rejects invalid reducedMotion', () => {
    const result = appearancePrefsSchema.safeParse({
      ...APPEARANCE_DEFAULTS,
      reducedMotion: 'sometimes',
    })
    expect(result.success).toBe(false)
  })

  it('accepts all valid textSize values', () => {
    for (const size of [16, 18, 20, 22] as const) {
      const result = appearancePrefsSchema.safeParse({ ...APPEARANCE_DEFAULTS, textSize: size })
      expect(result.success).toBe(true)
    }
  })
})

describe('patchAppearancePrefsSchema', () => {
  it('allows partial update with only theme', () => {
    const result = patchAppearancePrefsSchema.safeParse({ theme: 'dark' })
    expect(result.success).toBe(true)
    expect(result.data).toEqual({ theme: 'dark' })
  })

  it('allows empty object', () => {
    const result = patchAppearancePrefsSchema.safeParse({})
    expect(result.success).toBe(true)
  })

  it('rejects unknown keys (strips them)', () => {
    const result = patchAppearancePrefsSchema.safeParse({ theme: 'light', unknown: true })
    expect(result.success).toBe(true)
    expect(result.data).not.toHaveProperty('unknown')
  })
})

describe('migrateAppearancePrefs', () => {
  it('returns defaults for null', () => {
    expect(migrateAppearancePrefs(null)).toEqual(APPEARANCE_DEFAULTS)
  })

  it('returns defaults for undefined', () => {
    expect(migrateAppearancePrefs(undefined)).toEqual(APPEARANCE_DEFAULTS)
  })

  it('returns defaults for non-object', () => {
    expect(migrateAppearancePrefs('string')).toEqual(APPEARANCE_DEFAULTS)
    expect(migrateAppearancePrefs(42)).toEqual(APPEARANCE_DEFAULTS)
  })

  it('preserves valid values', () => {
    const input = {
      version: 1,
      theme: 'dark',
      textSize: 20,
      density: 'compact',
      reducedMotion: 'always',
      liturgicalPaletteOpt: false,
    }
    const result = migrateAppearancePrefs(input)
    expect(result.theme).toBe('dark')
    expect(result.textSize).toBe(20)
    expect(result.density).toBe('compact')
    expect(result.reducedMotion).toBe('always')
    expect(result.liturgicalPaletteOpt).toBe(false)
  })

  it('falls back to defaults for invalid field values', () => {
    const result = migrateAppearancePrefs({ theme: 'neon', textSize: 15, density: 'ultra' })
    expect(result.theme).toBe(APPEARANCE_DEFAULTS.theme)
    expect(result.textSize).toBe(APPEARANCE_DEFAULTS.textSize)
    expect(result.density).toBe(APPEARANCE_DEFAULTS.density)
  })

  it('sets version to 1', () => {
    expect(migrateAppearancePrefs({}).version).toBe(1)
  })
})

describe('APPEARANCE_DEFAULTS', () => {
  it('has version 1', () => {
    expect(APPEARANCE_DEFAULTS.version).toBe(1)
  })

  it('passes schema validation', () => {
    expect(appearancePrefsSchema.safeParse(APPEARANCE_DEFAULTS).success).toBe(true)
  })
})
