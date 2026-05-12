import { describe, expect, it } from 'vitest'

import { needsOnboarding } from './needs-onboarding'

function makeLegal(overrides?: { cguVersion?: string; confidentialiteVersion?: string }) {
  return {
    cguVersion: '1.0',
    confidentialiteVersion: '1.0',
    ...overrides,
  }
}

function makeUser(overrides?: {
  paroisse?: number | null
  acceptedCguVersion?: string | null
  acceptedConfidentialiteVersion?: string | null
}) {
  return {
    paroisse: 1 as number | null,
    acceptedCguVersion: '1.0' as string | null,
    acceptedConfidentialiteVersion: '1.0' as string | null,
    ...overrides,
  }
}

describe('needsOnboarding', () => {
  it('returns all 3 missing steps when everything is null', () => {
    const res = needsOnboarding(
      makeUser({ paroisse: null, acceptedCguVersion: null, acceptedConfidentialiteVersion: null }),
      makeLegal(),
    )
    expect(res.needed).toBe(true)
    expect(res.missingSteps).toEqual(['paroisse', 'cgu', 'confidentialite'])
  })

  it('returns paroisse missing only when paroisse is null but legal accepted', () => {
    const res = needsOnboarding(makeUser({ paroisse: null }), makeLegal())
    expect(res.needed).toBe(true)
    expect(res.missingSteps).toEqual(['paroisse'])
  })

  it('returns cgu + confidentialite missing when paroisse set but legal not accepted', () => {
    const res = needsOnboarding(
      makeUser({ acceptedCguVersion: null, acceptedConfidentialiteVersion: null }),
      makeLegal(),
    )
    expect(res.needed).toBe(true)
    expect(res.missingSteps).toEqual(['cgu', 'confidentialite'])
  })

  it('returns needed=false when all set and versions match', () => {
    const res = needsOnboarding(makeUser(), makeLegal())
    expect(res.needed).toBe(false)
    expect(res.missingSteps).toEqual([])
  })

  it('detects CGU version bump and returns cgu+confidentialite only', () => {
    const res = needsOnboarding(
      makeUser(),
      makeLegal({ cguVersion: '2.0', confidentialiteVersion: '1.0' }),
    )
    expect(res.needed).toBe(true)
    expect(res.missingSteps).toEqual(['cgu'])
  })

  it('detects confidentialite version bump', () => {
    const res = needsOnboarding(
      makeUser(),
      makeLegal({ cguVersion: '1.0', confidentialiteVersion: '2.0' }),
    )
    expect(res.needed).toBe(true)
    expect(res.missingSteps).toEqual(['confidentialite'])
  })

  it('detects both version bumps when paroisse already set', () => {
    const res = needsOnboarding(
      makeUser(),
      makeLegal({ cguVersion: '2.0', confidentialiteVersion: '2.0' }),
    )
    expect(res.needed).toBe(true)
    expect(res.missingSteps).toEqual(['cgu', 'confidentialite'])
  })
})
