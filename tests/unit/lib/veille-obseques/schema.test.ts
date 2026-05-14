import { describe, expect, it } from 'vitest'

import { urgentContactSchema } from '@/lib/veille-obseques/schema'

describe('urgentContactSchema', () => {
  it('accepts valid data', () => {
    const result = urgentContactSchema.safeParse({
      nom: 'Marie Dupont',
      telephone: '06 08 93 81 07',
      message: "Besoin d'aide",
    })
    expect(result.success).toBe(true)
  })

  it('rejects nom too short', () => {
    const result = urgentContactSchema.safeParse({ nom: 'A', telephone: '06 08 93 81 07' })
    expect(result.success).toBe(false)
  })

  it('rejects nom too long', () => {
    const result = urgentContactSchema.safeParse({
      nom: 'A'.repeat(81),
      telephone: '06 08 93 81 07',
    })
    expect(result.success).toBe(false)
  })

  it('rejects invalid phone', () => {
    const result = urgentContactSchema.safeParse({
      nom: 'Marie',
      telephone: '123',
    })
    expect(result.success).toBe(false)
  })

  it('accepts valid +33 phone', () => {
    const result = urgentContactSchema.safeParse({
      nom: 'Marie',
      telephone: '+33608938107',
    })
    expect(result.success).toBe(true)
  })

  it('rejects message over 500 chars', () => {
    const result = urgentContactSchema.safeParse({
      nom: 'Marie',
      telephone: '06 08 93 81 07',
      message: 'A'.repeat(501),
    })
    expect(result.success).toBe(false)
  })

  it('accepts optional empty message', () => {
    const result = urgentContactSchema.safeParse({
      nom: 'Marie',
      telephone: '06 08 93 81 07',
    })
    expect(result.success).toBe(true)
  })

  it('accepts honeypot field empty', () => {
    const result = urgentContactSchema.safeParse({
      nom: 'Marie',
      telephone: '06 08 93 81 07',
      _website: '',
    })
    expect(result.success).toBe(true)
  })

  it('accepts honeypot field filled (server rejects silently)', () => {
    const result = urgentContactSchema.safeParse({
      nom: 'Marie',
      telephone: '06 08 93 81 07',
      _website: 'spam.com',
    })
    expect(result.success).toBe(true)
  })
})
