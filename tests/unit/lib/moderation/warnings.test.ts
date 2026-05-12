import { describe, it, expect } from 'vitest'
import { shouldAutoSuspend, computeSuspensionEnd } from '@/lib/moderation/warnings'

describe('warnings', () => {
  describe('shouldAutoSuspend', () => {
    it('returns false below threshold', () => {
      expect(shouldAutoSuspend(0)).toBe(false)
      expect(shouldAutoSuspend(1)).toBe(false)
      expect(shouldAutoSuspend(2)).toBe(false)
    })

    it('returns true at threshold', () => {
      expect(shouldAutoSuspend(3)).toBe(true)
    })

    it('returns true above threshold', () => {
      expect(shouldAutoSuspend(4)).toBe(true)
    })
  })

  describe('computeSuspensionEnd', () => {
    it('returns a date 24 hours in the future', () => {
      const before = Date.now()
      const end = computeSuspensionEnd()
      const after = Date.now()
      const diff = end.getTime() - before
      expect(diff).toBeGreaterThanOrEqual(24 * 60 * 60 * 1000 - 1000)
      expect(diff).toBeLessThanOrEqual(24 * 60 * 60 * 1000 + (after - before))
    })
  })
})
