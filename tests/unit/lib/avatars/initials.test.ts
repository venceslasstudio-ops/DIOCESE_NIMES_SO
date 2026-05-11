import { describe, it, expect } from 'vitest'
import { getInitials, getInitialsBgColor } from '@/lib/avatars/initials'

describe('getInitials', () => {
  it('returns two letters for first and last name', () => {
    expect(getInitials('Marie-Pierre Dupont')).toBe('MP')
  })

  it('returns two letters for single word with ≥2 chars', () => {
    expect(getInitials('Cécile')).toBe('CE')
  })

  it('returns one letter for single char', () => {
    expect(getInitials('A')).toBe('A')
  })

  it('handles hyphenated names', () => {
    expect(getInitials('Jean-Marc D.')).toBe('JM')
  })

  it('returns ? for empty string', () => {
    expect(getInitials('')).toBe('?')
  })

  it('returns ? for whitespace only', () => {
    expect(getInitials('   ')).toBe('?')
  })

  it('handles unicode names', () => {
    expect(getInitials('François')).toBe('FR')
  })

  it('handles names with apostrophes', () => {
    expect(getInitials("Jean d'Arc")).toBe('JD')
  })

  it('handles names with trailing dots', () => {
    expect(getInitials('Paul T.')).toBe('PT')
  })

  it('handles composed unicode chars', () => {
    expect(getInitials('Æthelred')).toBe('ÆT')
  })
})

describe('getInitialsBgColor', () => {
  it('returns deterministic color for same seed', () => {
    const a = getInitialsBgColor('Jean Dupont')
    const b = getInitialsBgColor('Jean Dupont')
    expect(a).toBe(b)
  })

  it('returns a valid gradient string', () => {
    const color = getInitialsBgColor('test')
    expect(color).toContain('from-')
    expect(color).toContain('to-')
  })

  it('returns fallback for empty seed', () => {
    expect(getInitialsBgColor('')).toBeTruthy()
  })
})
