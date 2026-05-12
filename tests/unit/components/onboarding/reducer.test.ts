import { describe, expect, it } from 'vitest'

import {
  onboardingReducer,
  getInitialState,
  type OnboardingState,
} from '@/components/onboarding/onboarding-flow-reducer'

describe('onboardingReducer', () => {
  const base: OnboardingState = {
    step: 1,
    paroisseId: null,
    notifPermission: 'pending',
    cguChecked: false,
    confChecked: false,
  }

  it('advances from step 1 to 2', () => {
    const next = onboardingReducer(base, { type: 'NEXT' })
    expect(next.step).toBe(2)
  })

  it('advances from step 3 to 4', () => {
    const s = { ...base, step: 3 as const }
    const next = onboardingReducer(s, { type: 'NEXT' })
    expect(next.step).toBe(4)
  })

  it('does not advance past 4', () => {
    const s = { ...base, step: 4 as const }
    const next = onboardingReducer(s, { type: 'NEXT' })
    expect(next.step).toBe(4)
  })

  it('goes back from 2 to 1', () => {
    const s = { ...base, step: 2 as const }
    const prev = onboardingReducer(s, { type: 'PREV' })
    expect(prev.step).toBe(1)
  })

  it('does not go back before 1', () => {
    const prev = onboardingReducer(base, { type: 'PREV' })
    expect(prev.step).toBe(1)
  })

  it('sets paroisse', () => {
    const state = onboardingReducer(base, { type: 'SET_PAROISSE', id: 3 })
    expect(state.paroisseId).toBe(3)
  })

  it('sets notification permission', () => {
    const state = onboardingReducer(base, { type: 'SET_NOTIF_PERMISSION', state: 'granted' })
    expect(state.notifPermission).toBe('granted')
  })

  it('sets CGU and confidentialite checkboxes', () => {
    const s1 = onboardingReducer(base, { type: 'SET_CGU', checked: true })
    expect(s1.cguChecked).toBe(true)
    const s2 = onboardingReducer(s1, { type: 'SET_CONF', checked: true })
    expect(s2.confChecked).toBe(true)
  })

  it('SKIP_ALL returns current state', () => {
    const s = { ...base, step: 2 as const }
    const next = onboardingReducer(s, { type: 'SKIP_ALL' })
    expect(next).toEqual(s)
  })
})

describe('getInitialState', () => {
  it('returns step 1 by default', () => {
    const s = getInitialState(1)
    expect(s.step).toBe(1)
    expect(s.paroisseId).toBeNull()
  })

  it('returns step 4 when requested', () => {
    const s = getInitialState(4)
    expect(s.step).toBe(4)
  })
})
