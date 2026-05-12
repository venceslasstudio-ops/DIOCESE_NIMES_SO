import { describe, it, expect } from 'vitest'
import {
  validateCustomKey,
  validateCustomFields,
  formatCustomLabel,
} from '@/lib/profile/custom-field-labels'

describe('validateCustomKey', () => {
  it('accepts valid snake_case keys', () => {
    expect(validateCustomKey('instagram').valid).toBe(true)
    expect(validateCustomKey('telephone_paroisse').valid).toBe(true)
    expect(validateCustomKey('a1_b2').valid).toBe(true)
  })

  it('rejects keys starting with digit or underscore', () => {
    expect(validateCustomKey('1abc').valid).toBe(false)
    expect(validateCustomKey('_abc').valid).toBe(false)
  })

  it('rejects too short or too long keys', () => {
    expect(validateCustomKey('a').valid).toBe(false)
    expect(validateCustomKey('ab').valid).toBe(true)
    const longKey = 'a'.repeat(41)
    expect(validateCustomKey(longKey).valid).toBe(false)
  })
})

describe('validateCustomFields', () => {
  it('accepts null', () => {
    expect(validateCustomFields(null).valid).toBe(true)
  })

  it('accepts up to 8 fields', () => {
    const fields: Record<string, string> = {}
    for (let i = 0; i < 8; i++) fields[`key${String(i)}`] = 'val'
    expect(validateCustomFields(fields).valid).toBe(true)
  })

  it('rejects more than 8 fields', () => {
    const fields: Record<string, string> = {}
    for (let i = 0; i < 9; i++) fields[`key${String(i)}`] = 'val'
    expect(validateCustomFields(fields).valid).toBe(false)
  })

  it('rejects invalid key', () => {
    expect(validateCustomFields({ '123': 'val' }).valid).toBe(false)
  })

  it('rejects value too long', () => {
    const fields = { instagram: 'x'.repeat(201) }
    expect(validateCustomFields(fields).valid).toBe(false)
  })
})

describe('formatCustomLabel', () => {
  it('returns known label', () => {
    expect(formatCustomLabel('instagram')).toBe('Instagram')
  })

  it('formats unknown snake_case key', () => {
    expect(formatCustomLabel('mon_champ')).toBe('Mon Champ')
  })
})
