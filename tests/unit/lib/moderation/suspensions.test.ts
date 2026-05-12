import { describe, it, expect } from 'vitest'
import { isCurrentlySuspended } from '@/lib/moderation/suspensions'

describe('isCurrentlySuspended', () => {
  it('returns false when suspendedUntil is null', () => {
    expect(isCurrentlySuspended(null)).toBe(false)
  })

  it('returns false when suspendedUntil is undefined', () => {
    expect(isCurrentlySuspended(undefined)).toBe(false)
  })

  it('returns false when suspension has expired', () => {
    const past = new Date(Date.now() - 60 * 60 * 1000).toISOString()
    expect(isCurrentlySuspended(past)).toBe(false)
  })

  it('returns true when suspension is in the future', () => {
    const future = new Date(Date.now() + 60 * 60 * 1000).toISOString()
    expect(isCurrentlySuspended(future)).toBe(true)
  })
})
