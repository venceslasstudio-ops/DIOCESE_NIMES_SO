import { describe, it, expect } from 'vitest'

import {
  privacyPrefsSchema,
  privacyPrefsPartialSchema,
  normalizePrivacyPrefs,
  getDefaultPrivacyPrefs,
  type PrivacyPrefs,
} from '@/lib/privacy/privacy-schema'
import { canSeeProfile } from '@/lib/privacy/can-see-profile'

describe('Privacy flow integration', () => {
  describe('Schema validation', () => {
    it('defaults pass full schema validation', () => {
      const defaults = getDefaultPrivacyPrefs()
      expect(privacyPrefsSchema.safeParse(defaults).success).toBe(true)
    })

    it('partial schema accepts single field updates', () => {
      const partial = { profileVisibility: 'public' }
      expect(privacyPrefsPartialSchema.safeParse(partial).success).toBe(true)
    })

    it('invalid visibility value fails validation', () => {
      const invalid = { profileVisibility: 'everyone' }
      expect(privacyPrefsPartialSchema.safeParse(invalid).success).toBe(false)
    })
  })

  describe('Normalization', () => {
    it('null/undefined input returns defaults', () => {
      const result = normalizePrivacyPrefs(null)
      expect(result.profileVisibility).toBe('paroisse')
      expect(result.messageFromWhom).toBe('paroisse')
    })

    it('valid input is preserved', () => {
      const input: PrivacyPrefs = {
        version: 1,
        profileVisibility: 'public',
        messageFromWhom: 'verifies',
        vieParoisseDisplay: 'full',
        searchableInDirectory: true,
        showInBenevolatBoard: false,
        allowComments: false,
        cookies: { analytics: false, preferences: true },
      }
      expect(normalizePrivacyPrefs(input)).toEqual(input)
    })

    it('malformed input returns defaults', () => {
      const result = normalizePrivacyPrefs({ invalid: true })
      expect(result.profileVisibility).toBe('paroisse')
    })
  })

  describe('canSeeProfile matrix', () => {
    const mockTarget = {
      id: 2,
      role: 'utilisateur',
      verifie: true,
      paroisse: 10,
      privacyPrefs: { profileVisibility: 'paroisse' },
    }

    it('public → visible to anonymous', () => {
      expect(
        canSeeProfile(null, {
          ...mockTarget,
          privacyPrefs: { profileVisibility: 'public' },
        } as unknown as Parameters<typeof canSeeProfile>[1]),
      ).toBe(true)
    })

    it('private → invisible to others', () => {
      expect(
        canSeeProfile(
          { id: 3, role: 'utilisateur', verifie: true, paroisse: 10 } as unknown as Parameters<
            typeof canSeeProfile
          >[0],
          {
            ...mockTarget,
            privacyPrefs: { profileVisibility: 'private' },
          } as unknown as Parameters<typeof canSeeProfile>[1],
        ),
      ).toBe(false)
    })

    it('paroisse → visible to same paroisse verified', () => {
      expect(
        canSeeProfile(
          { id: 3, role: 'utilisateur', verifie: true, paroisse: 10 } as unknown as Parameters<
            typeof canSeeProfile
          >[0],
          mockTarget as unknown as Parameters<typeof canSeeProfile>[1],
        ),
      ).toBe(true)
    })

    it('paroisse → invisible to different paroisse', () => {
      expect(
        canSeeProfile(
          { id: 3, role: 'utilisateur', verifie: true, paroisse: 20 } as unknown as Parameters<
            typeof canSeeProfile
          >[0],
          mockTarget as unknown as Parameters<typeof canSeeProfile>[1],
        ),
      ).toBe(false)
    })
  })
})
