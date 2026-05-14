import { describe, it, expect } from 'vitest'
import { parseSemver, compareSemver, majorBumped } from './semver'

describe('parseSemver', () => {
  it('parse 1.0.0', () => {
    expect(parseSemver('1.0.0')).toEqual({ major: 1, minor: 0, patch: 0 })
  })
  it('parse 2.3.4', () => {
    expect(parseSemver('2.3.4')).toEqual({ major: 2, minor: 3, patch: 4 })
  })
  it('reject invalid', () => {
    expect(() => parseSemver('1.0')).toThrow()
    expect(() => parseSemver('1.0.0.0')).toThrow()
    expect(() => parseSemver('abc')).toThrow()
    expect(() => parseSemver('')).toThrow()
  })
})

describe('compareSemver', () => {
  it('equal', () => {
    expect(compareSemver({ major: 1, minor: 0, patch: 0 }, { major: 1, minor: 0, patch: 0 })).toBe(
      0,
    )
  })
  it('greater major', () => {
    expect(compareSemver({ major: 2, minor: 0, patch: 0 }, { major: 1, minor: 9, patch: 9 })).toBe(
      1,
    )
  })
  it('lesser major', () => {
    expect(compareSemver({ major: 1, minor: 9, patch: 9 }, { major: 2, minor: 0, patch: 0 })).toBe(
      -1,
    )
  })
  it('greater minor', () => {
    expect(compareSemver({ major: 1, minor: 1, patch: 0 }, { major: 1, minor: 0, patch: 0 })).toBe(
      1,
    )
  })
  it('greater patch', () => {
    expect(compareSemver({ major: 1, minor: 0, patch: 1 }, { major: 1, minor: 0, patch: 0 })).toBe(
      1,
    )
  })
})

describe('majorBumped', () => {
  it('null accepted -> true', () => {
    expect(majorBumped(null, '1.0.0')).toBe(true)
    expect(majorBumped(undefined, '1.0.0')).toBe(true)
  })
  it('same major -> false', () => {
    expect(majorBumped('1.0.0', '1.1.0')).toBe(false)
    expect(majorBumped('1.0.0', '1.0.1')).toBe(false)
    expect(majorBumped('1.0.0', '1.9.9')).toBe(false)
  })
  it('higher major -> true', () => {
    expect(majorBumped('1.0.0', '2.0.0')).toBe(true)
    expect(majorBumped('1.5.3', '2.0.0')).toBe(true)
  })
  it('lower major -> false', () => {
    expect(majorBumped('2.0.0', '1.0.0')).toBe(false)
  })
  it('malformed accepted -> true', () => {
    expect(majorBumped('invalid', '1.0.0')).toBe(true)
  })
})
