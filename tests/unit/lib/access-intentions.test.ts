/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-argument */
import { describe, it, expect } from 'vitest'
import {
  intentionRead,
  intentionCreate,
  intentionUpdate,
  intentionDelete,
} from '@/lib/payload/access-intentions'

describe('IntentionsPriere RBAC', () => {
  it('intentionCreate: should always return true for public creation', () => {
    expect(intentionCreate({ req: { user: null } } as any)).toBe(true)
    expect(intentionCreate({ req: { user: { role: 'utilisateur' } } } as any)).toBe(true)
  })

  describe('intentionRead', () => {
    it('should return true for super-admin', () => {
      expect(intentionRead({ req: { user: { role: 'super-admin' } } } as any)).toBe(true)
    })

    it('should return true for pretre', () => {
      expect(intentionRead({ req: { user: { role: 'pretre' } } } as any)).toBe(true)
    })

    it('should return true for moderateur', () => {
      expect(intentionRead({ req: { user: { role: 'moderateur' } } } as any)).toBe(true)
    })

    it('should return filter for unauthenticated or normal users', () => {
      const publicResult = intentionRead({ req: { user: null } } as any)
      expect(publicResult).toEqual({ statut: { equals: 'approved' } })

      const userResult = intentionRead({ req: { user: { role: 'utilisateur' } } } as any)
      expect(userResult).toEqual({ statut: { equals: 'approved' } })
    })
  })

  describe('intentionUpdate', () => {
    it('should return false for unauthenticated', () => {
      expect(intentionUpdate({ req: { user: null } } as any)).toBe(false)
    })

    it('should return false for normal users', () => {
      expect(intentionUpdate({ req: { user: { role: 'utilisateur' } } } as any)).toBe(false)
    })

    it('should return true for admins/moderateurs', () => {
      expect(intentionUpdate({ req: { user: { role: 'super-admin' } } } as any)).toBe(true)
      expect(intentionUpdate({ req: { user: { role: 'pretre' } } } as any)).toBe(true)
      expect(intentionUpdate({ req: { user: { role: 'moderateur' } } } as any)).toBe(true)
    })
  })

  describe('intentionDelete', () => {
    it('should return false for unauthenticated', () => {
      expect(intentionDelete({ req: { user: null } } as any)).toBe(false)
    })

    it('should return false for normal users', () => {
      expect(intentionDelete({ req: { user: { role: 'utilisateur' } } } as any)).toBe(false)
    })

    it('should return true for admins/moderateurs', () => {
      expect(intentionDelete({ req: { user: { role: 'super-admin' } } } as any)).toBe(true)
      expect(intentionDelete({ req: { user: { role: 'pretre' } } } as any)).toBe(true)
      expect(intentionDelete({ req: { user: { role: 'moderateur' } } } as any)).toBe(true)
    })
  })
})
