import { describe, it, expect } from 'vitest'

import { getDisplayName } from '@/lib/vie-paroisse/get-display-name'

describe('getDisplayName', () => {
  it('returns full name when vieParoisseDisplay is full', () => {
    expect(
      getDisplayName(
        { nom: 'Dupont', prenom: 'Marc' },
        {},
        { profileVisibility: 'paroisse', vieParoisseDisplay: 'full' },
      ),
    ).toBe('Marc Dupont')
  })

  it('returns initials when vieParoisseDisplay is initial', () => {
    expect(
      getDisplayName(
        { nom: 'Dupont', prenom: 'Marc' },
        {},
        { profileVisibility: 'paroisse', vieParoisseDisplay: 'initial' },
      ),
    ).toBe('M. D.')
  })

  it('returns empty string when vieParoisseDisplay is invisible (non-self)', () => {
    expect(
      getDisplayName(
        { nom: 'Dupont', prenom: 'Marc' },
        {},
        { profileVisibility: 'paroisse', vieParoisseDisplay: 'invisible' },
      ),
    ).toBe('')
  })

  it('returns full name when invisible but isSelf', () => {
    expect(
      getDisplayName(
        { nom: 'Dupont', prenom: 'Marc' },
        { isSelf: true },
        { profileVisibility: 'paroisse', vieParoisseDisplay: 'invisible' },
      ),
    ).toBe('Marc Dupont')
  })

  it('returns full name when invisible but isModerator', () => {
    expect(
      getDisplayName(
        { nom: 'Dupont', prenom: 'Marc' },
        { isModerator: true },
        { profileVisibility: 'paroisse', vieParoisseDisplay: 'invisible' },
      ),
    ).toBe('Marc Dupont')
  })

  it('defaults to initial when no privacyPrefs provided', () => {
    expect(getDisplayName({ nom: 'Dupont', prenom: 'Marc' })).toBe('M. D.')
  })

  it('handles missing prenom gracefully', () => {
    expect(getDisplayName({ nom: 'Dupont' }, {}, { vieParoisseDisplay: 'full' })).toBe('Dupont')
    expect(getDisplayName({ nom: 'Dupont' }, {}, { vieParoisseDisplay: 'initial' })).toBe('D.')
  })

  it('handles missing nom gracefully', () => {
    expect(getDisplayName({ prenom: 'Marc' }, {}, { vieParoisseDisplay: 'full' })).toBe('Marc')
    expect(getDisplayName({ prenom: 'Marc' }, {}, { vieParoisseDisplay: 'initial' })).toBe('M.')
  })

  it('returns empty string when both names missing', () => {
    expect(getDisplayName({})).toBe('')
  })
})
