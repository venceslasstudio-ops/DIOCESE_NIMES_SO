import { describe, it, expect } from 'vitest'
import { majorBumped } from '@/lib/legal/semver'

describe('legal minor bump middleware logic', () => {
  it('does not trigger re-acceptance on minor bump', () => {
    expect(majorBumped('1.0.0', '1.1.0')).toBe(false)
  })

  it('does not trigger re-acceptance on patch bump', () => {
    expect(majorBumped('1.0.0', '1.0.1')).toBe(false)
  })

  it('does not trigger re-acceptance when version stays same', () => {
    expect(majorBumped('1.2.3', '1.2.3')).toBe(false)
  })
})
