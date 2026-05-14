import { describe, it, expect } from 'vitest'
import { ValidationError } from 'payload'

import { validateLegalVersionBump } from '@/hooks/validate-legal-version'

function makeArgs(data: unknown, originalDoc?: unknown) {
  return {
    data,
    originalDoc,
    req: {} as any,
    context: {} as any,
    global: { slug: 'cgu' } as any,
  }
}

describe('validateLegalVersionBump', () => {
  const hook = validateLegalVersionBump('cgu')

  it('allows create with valid semver', () => {
    const result = hook(makeArgs({ version: '1.0.0' }, undefined))
    expect(result).toEqual({ version: '1.0.0' })
  })

  it('rejects missing version', () => {
    expect(() => hook(makeArgs({}))).toThrow(ValidationError)
  })

  it('rejects invalid semver format', () => {
    expect(() => hook(makeArgs({ version: 'abc' }))).toThrow(ValidationError)
  })

  it('allows update when version bumps', () => {
    const result = hook(makeArgs({ version: '1.1.0' }, { version: '1.0.0' }))
    expect(result).toEqual({ version: '1.1.0' })
  })

  it('rejects update without version change', () => {
    expect(() => hook(makeArgs({ version: '1.0.0' }, { version: '1.0.0' }))).toThrow(
      ValidationError,
    )
  })

  it('rejects version regression', () => {
    expect(() => hook(makeArgs({ version: '0.9.0' }, { version: '1.0.0' }))).toThrow(
      ValidationError,
    )
  })
})
