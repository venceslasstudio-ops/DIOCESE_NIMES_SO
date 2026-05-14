import { describe, expect, it } from 'vitest'
import {
  normalizePhoneE164,
  formatPhoneDisplay,
  isValidFrenchPhone,
} from '@/lib/veille-obseques/phone-helpers'

describe('normalizePhoneE164', () => {
  it('converts 06 08 93 81 07 to +33608938107', () => {
    expect(normalizePhoneE164('06 08 93 81 07')).toBe('+33608938107')
  })

  it('converts +33608938107 to +33608938107', () => {
    expect(normalizePhoneE164('+33608938107')).toBe('+33608938107')
  })

  it('converts 0608938107 to +33608938107', () => {
    expect(normalizePhoneE164('0608938107')).toBe('+33608938107')
  })

  it('returns ambiguous 33-prefixed input unchanged', () => {
    expect(normalizePhoneE164('330608938107')).toBe('330608938107')
  })
})

describe('formatPhoneDisplay', () => {
  it('formats +33608938107 as 06 08 93 81 07', () => {
    expect(formatPhoneDisplay('+33608938107')).toBe('06 08 93 81 07')
  })

  it('returns input unchanged for non-standard length', () => {
    expect(formatPhoneDisplay('+33123')).toBe('+33123')
  })
})

describe('isValidFrenchPhone', () => {
  it('returns true for valid French mobile', () => {
    expect(isValidFrenchPhone('06 08 93 81 07')).toBe(true)
  })

  it('returns true for valid French landline', () => {
    expect(isValidFrenchPhone('04 90 00 00 00')).toBe(true)
  })

  it('returns false for invalid phone', () => {
    expect(isValidFrenchPhone('123')).toBe(false)
  })

  it('returns true for +33 format', () => {
    expect(isValidFrenchPhone('+33608938107')).toBe(true)
  })
})
