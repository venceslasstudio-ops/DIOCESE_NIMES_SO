import { describe, it, expect } from 'vitest'

import { canSeeProfile } from '@/lib/privacy/can-see-profile'

type MockUser = {
  id: number
  role?: string | null
  verifie?: boolean | null
  paroisse?: number | { id?: number } | null
  privacyPrefs?: unknown
}

function mockUser(opts: Partial<MockUser> = {}): MockUser {
  return { id: 1, role: 'utilisateur', verifie: true, paroisse: 10, ...opts }
}

function mockTarget(opts: Partial<MockUser> = {}): MockUser {
  return {
    id: 2,
    role: 'utilisateur',
    verifie: true,
    paroisse: 10,
    privacyPrefs: { profileVisibility: 'paroisse' },
    ...opts,
  }
}

describe('canSeeProfile', () => {
  it('returns true for public visibility (no auth needed)', () => {
    const target = mockTarget({ privacyPrefs: { profileVisibility: 'public' } })
    expect(canSeeProfile(null, target as unknown as Parameters<typeof canSeeProfile>[1])).toBe(true)
  })

  it('returns false for private/paroisse/verifies without auth', () => {
    expect(
      canSeeProfile(
        null,
        mockTarget({ privacyPrefs: { profileVisibility: 'private' } }) as unknown as Parameters<
          typeof canSeeProfile
        >[1],
      ),
    ).toBe(false)
    expect(
      canSeeProfile(
        null,
        mockTarget({ privacyPrefs: { profileVisibility: 'paroisse' } }) as unknown as Parameters<
          typeof canSeeProfile
        >[1],
      ),
    ).toBe(false)
    expect(
      canSeeProfile(
        null,
        mockTarget({ privacyPrefs: { profileVisibility: 'verifies' } }) as unknown as Parameters<
          typeof canSeeProfile
        >[1],
      ),
    ).toBe(false)
  })

  it('returns true when viewer is the target (self)', () => {
    const target = mockTarget({ id: 1, privacyPrefs: { profileVisibility: 'private' } })
    expect(
      canSeeProfile(
        mockUser({ id: 1 }) as unknown as Parameters<typeof canSeeProfile>[0],
        target as unknown as Parameters<typeof canSeeProfile>[1],
      ),
    ).toBe(true)
  })

  it('returns true for super-admin regardless of visibility', () => {
    const target = mockTarget({ privacyPrefs: { profileVisibility: 'private' } })
    expect(
      canSeeProfile(
        mockUser({ role: 'super-admin' }) as unknown as Parameters<typeof canSeeProfile>[0],
        target as unknown as Parameters<typeof canSeeProfile>[1],
      ),
    ).toBe(true)
  })

  it('returns true for moderateur regardless of visibility', () => {
    const target = mockTarget({ privacyPrefs: { profileVisibility: 'private' } })
    expect(
      canSeeProfile(
        mockUser({ role: 'moderateur' }) as unknown as Parameters<typeof canSeeProfile>[0],
        target as unknown as Parameters<typeof canSeeProfile>[1],
      ),
    ).toBe(true)
  })

  it('returns false for private visibility (non-admin, non-self)', () => {
    const target = mockTarget({ privacyPrefs: { profileVisibility: 'private' } })
    expect(
      canSeeProfile(
        mockUser() as unknown as Parameters<typeof canSeeProfile>[0],
        target as unknown as Parameters<typeof canSeeProfile>[1],
      ),
    ).toBe(false)
  })

  it('returns true for verifies visibility when viewer is verified', () => {
    const target = mockTarget({ privacyPrefs: { profileVisibility: 'verifies' } })
    expect(
      canSeeProfile(
        mockUser({ verifie: true }) as unknown as Parameters<typeof canSeeProfile>[0],
        target as unknown as Parameters<typeof canSeeProfile>[1],
      ),
    ).toBe(true)
  })

  it('returns false for verifies visibility when viewer is not verified', () => {
    const target = mockTarget({ privacyPrefs: { profileVisibility: 'verifies' } })
    expect(
      canSeeProfile(
        mockUser({ verifie: false }) as unknown as Parameters<typeof canSeeProfile>[0],
        target as unknown as Parameters<typeof canSeeProfile>[1],
      ),
    ).toBe(false)
  })

  it('returns true for paroisse visibility when same paroisse and verified', () => {
    const target = mockTarget({ privacyPrefs: { profileVisibility: 'paroisse' }, paroisse: 10 })
    expect(
      canSeeProfile(
        mockUser({ paroisse: 10, verifie: true }) as unknown as Parameters<typeof canSeeProfile>[0],
        target as unknown as Parameters<typeof canSeeProfile>[1],
      ),
    ).toBe(true)
  })

  it('returns false for paroisse visibility when different paroisse', () => {
    const target = mockTarget({ privacyPrefs: { profileVisibility: 'paroisse' }, paroisse: 10 })
    expect(
      canSeeProfile(
        mockUser({ paroisse: 20, verifie: true }) as unknown as Parameters<typeof canSeeProfile>[0],
        target as unknown as Parameters<typeof canSeeProfile>[1],
      ),
    ).toBe(false)
  })

  it('returns false for paroisse visibility when not verified', () => {
    const target = mockTarget({ privacyPrefs: { profileVisibility: 'paroisse' }, paroisse: 10 })
    expect(
      canSeeProfile(
        mockUser({ paroisse: 10, verifie: false }) as unknown as Parameters<
          typeof canSeeProfile
        >[0],
        target as unknown as Parameters<typeof canSeeProfile>[1],
      ),
    ).toBe(false)
  })

  it('defaults to paroisse when visibility is missing/invalid', () => {
    const target = mockTarget({ privacyPrefs: {}, paroisse: 10 })
    expect(
      canSeeProfile(
        mockUser({ paroisse: 10, verifie: true }) as unknown as Parameters<typeof canSeeProfile>[0],
        target as unknown as Parameters<typeof canSeeProfile>[1],
      ),
    ).toBe(true)
    expect(
      canSeeProfile(
        mockUser({ paroisse: 20, verifie: true }) as unknown as Parameters<typeof canSeeProfile>[0],
        target as unknown as Parameters<typeof canSeeProfile>[1],
      ),
    ).toBe(false)
  })

  it('returns false when target is null', () => {
    expect(
      canSeeProfile(
        mockUser() as unknown as Parameters<typeof canSeeProfile>[0],
        null as unknown as Parameters<typeof canSeeProfile>[1],
      ),
    ).toBe(false)
  })

  it('handles paroisse as object with id', () => {
    const target = mockTarget({
      privacyPrefs: { profileVisibility: 'paroisse' },
      paroisse: { id: 10 },
    })
    expect(
      canSeeProfile(
        mockUser({ paroisse: { id: 10 }, verifie: true }) as unknown as Parameters<
          typeof canSeeProfile
        >[0],
        target as unknown as Parameters<typeof canSeeProfile>[1],
      ),
    ).toBe(true)
  })
})
