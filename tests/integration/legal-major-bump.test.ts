import { describe, it, expect } from 'vitest'
import { majorBumped } from '@/lib/legal/semver'

describe('legal major bump middleware logic', () => {
  it('detects major bump from 1.0.0 to 2.0.0', () => {
    expect(majorBumped('1.0.0', '2.0.0')).toBe(true)
  })

  it('does not detect major bump from 1.0.0 to 1.1.0', () => {
    expect(majorBumped('1.0.0', '1.1.0')).toBe(false)
  })

  it('does not detect major bump from 1.0.0 to 1.0.1', () => {
    expect(majorBumped('1.0.0', '1.0.1')).toBe(false)
  })

  it('treats null accepted as bumped', () => {
    expect(majorBumped(null, '1.0.0')).toBe(true)
  })

  it('does not detect bump when versions equal', () => {
    expect(majorBumped('1.0.0', '1.0.0')).toBe(false)
  })

  it('does not detect bump on regression', () => {
    expect(majorBumped('2.0.0', '1.0.0')).toBe(false)
  })
})
