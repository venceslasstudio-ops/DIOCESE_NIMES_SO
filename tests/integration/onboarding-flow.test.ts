import { describe, expect, it } from 'vitest'

import { needsOnboarding } from '@/lib/onboarding/needs-onboarding'

describe('Onboarding flow integration', () => {
  it('new user needs all 3 steps', () => {
    const res = needsOnboarding(
      { paroisse: null, acceptedCguVersion: null, acceptedConfidentialiteVersion: null },
      { cguVersion: '1.0', confidentialiteVersion: '1.0' },
    )
    expect(res.needed).toBe(true)
    expect(res.missingSteps).toEqual(['paroisse', 'cgu', 'confidentialite'])
  })

  it('bump cgu reduces to legal only', () => {
    const res = needsOnboarding(
      { paroisse: 1, acceptedCguVersion: '1.0', acceptedConfidentialiteVersion: '1.0' },
      { cguVersion: '2.0', confidentialiteVersion: '1.0' },
    )
    expect(res.needed).toBe(true)
    expect(res.missingSteps).toEqual(['cgu'])
  })

  it('fully onboarded user returns needed=false', () => {
    const res = needsOnboarding(
      { paroisse: 1, acceptedCguVersion: '1.0', acceptedConfidentialiteVersion: '1.0' },
      { cguVersion: '1.0', confidentialiteVersion: '1.0' },
    )
    expect(res.needed).toBe(false)
    expect(res.missingSteps).toEqual([])
  })
})
