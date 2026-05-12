import { describe, it, expect, vi } from 'vitest'

/**
 * Tests d'intégration du flow apparence.
 * Vérifie la cohérence schema + migration + merge.
 */

vi.mock('@/lib/env', () => ({
  getEnv: () => ({ COOKIE_SIGNING_SECRET: 'test-secret-32-chars-at-minimum-!!!' }),
}))

import {
  appearancePrefsSchema,
  migrateAppearancePrefs,
  APPEARANCE_DEFAULTS,
  patchAppearancePrefsSchema,
} from '@/lib/appearance/schema'
import { signCookieValue, verifyCookieValue } from '@/lib/security/sign-cookie'

describe('Appearance flow integration', () => {
  describe('Migration + schema cohérence', () => {
    it('migrated prefs pass schema validation', () => {
      const raw = {
        theme: 'dark',
        textSize: 22,
        density: 'compact',
        reducedMotion: 'always',
        liturgicalPaletteOpt: false,
      }
      const migrated = migrateAppearancePrefs(raw)
      expect(appearancePrefsSchema.safeParse(migrated).success).toBe(true)
    })

    it('defaults pass schema validation', () => {
      expect(appearancePrefsSchema.safeParse(APPEARANCE_DEFAULTS).success).toBe(true)
    })
  })

  describe('Patch merge logic', () => {
    it('partial patch merges correctly', () => {
      const current = { ...APPEARANCE_DEFAULTS, theme: 'dark' as const, textSize: 18 as const }
      const partial = patchAppearancePrefsSchema.parse({ textSize: 20 })
      const merged = { ...current, ...partial }
      expect(merged.theme).toBe('dark')
      expect(merged.textSize).toBe(20)
    })

    it('patch with all fields replaces all values', () => {
      const current = { ...APPEARANCE_DEFAULTS }
      const partial = patchAppearancePrefsSchema.parse({
        theme: 'light',
        textSize: 22,
        density: 'compact',
        reducedMotion: 'always',
        liturgicalPaletteOpt: false,
      })
      const merged = { ...current, ...partial }
      expect(merged.theme).toBe('light')
      expect(merged.textSize).toBe(22)
      expect(merged.density).toBe('compact')
      expect(merged.reducedMotion).toBe('always')
      expect(merged.liturgicalPaletteOpt).toBe(false)
    })
  })

  describe('Cookie signing integration', () => {
    it('sign + verify round-trip for theme values', () => {
      const themes = ['light', 'dark', 'auto'] as const
      for (const theme of themes) {
        const signed = signCookieValue(theme)
        expect(verifyCookieValue(signed)).toBe(theme)
      }
    })

    it('tampered cookie returns null', () => {
      const signed = signCookieValue('dark')
      // Swap value to 'light' keeping original signature
      const sig = signed.split('.').pop() ?? ''
      expect(verifyCookieValue(`light.${sig}`)).toBeNull()
    })

    it('signed value has correct format aura_theme=value.sig', () => {
      const theme = 'dark'
      const signed = signCookieValue(theme)
      const cookie = `aura_theme=${signed}; Max-Age=2592000; Path=/; SameSite=Lax; Secure`
      // Extract theme from cookie as SSR does
      const match = /aura_theme=([^;.]+)/.exec(cookie)
      expect(match?.[1]).toBe(theme)
    })
  })

  describe('Migration from legacy/null data', () => {
    it('empty object → all defaults', () => {
      const result = migrateAppearancePrefs({})
      expect(result).toEqual(APPEARANCE_DEFAULTS)
    })

    it('partial data → fills missing with defaults', () => {
      const result = migrateAppearancePrefs({ theme: 'light' })
      expect(result.theme).toBe('light')
      expect(result.textSize).toBe(APPEARANCE_DEFAULTS.textSize)
      expect(result.density).toBe(APPEARANCE_DEFAULTS.density)
    })

    it('invalid field values → fall back to defaults for those fields', () => {
      const result = migrateAppearancePrefs({ theme: 'invalid', textSize: 999 })
      expect(result.theme).toBe(APPEARANCE_DEFAULTS.theme)
      expect(result.textSize).toBe(APPEARANCE_DEFAULTS.textSize)
    })
  })
})
