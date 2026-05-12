import { describe, it, expect } from 'vitest'
import { canModerateUser } from '@/lib/moderation/can-moderate'

describe('canModerateUser', () => {
  it('returns false when actor is null', () => {
    expect(canModerateUser(null, { id: 1, role: 'utilisateur' })).toBe(false)
  })

  it('returns false when target is null', () => {
    expect(canModerateUser({ id: 1, role: 'moderateur' }, null)).toBe(false)
  })

  it('returns false when actor is not a moderator', () => {
    expect(canModerateUser({ id: 1, role: 'utilisateur' }, { id: 2, role: 'utilisateur' })).toBe(
      false,
    )
  })

  it('returns false when actor tries to moderate themselves', () => {
    expect(canModerateUser({ id: 1, role: 'moderateur' }, { id: 1, role: 'utilisateur' })).toBe(
      false,
    )
  })

  it('returns true for moderator moderating another user', () => {
    expect(canModerateUser({ id: 1, role: 'moderateur' }, { id: 2, role: 'utilisateur' })).toBe(
      true,
    )
  })

  it('returns true for super-admin', () => {
    expect(canModerateUser({ id: 1, role: 'super-admin' }, { id: 2, role: 'utilisateur' })).toBe(
      true,
    )
  })

  it('returns true for pretre', () => {
    expect(canModerateUser({ id: 1, role: 'pretre' }, { id: 2, role: 'utilisateur' })).toBe(true)
  })
})
