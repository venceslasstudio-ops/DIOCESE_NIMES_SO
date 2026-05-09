/* eslint-disable @typescript-eslint/no-unsafe-argument */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi } from 'vitest'
import { Evenements } from '../../../collections/Evenements'

vi.mock('../../../lib/notifications/notification-queue', () => ({
  enqueueNotification: vi.fn(),
}))
vi.mock('../../../lib/logger', () => ({
  logger: { info: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn() },
}))
vi.mock('../../../hooks/syncWordPress', () => ({ syncWordPress: vi.fn() }))
vi.mock('../../../hooks/validateParoisseContrib', () => ({
  validateParoisseContrib: vi.fn(() => true),
}))

describe('Collection Evenements', () => {
  it('has correct slug', () => {
    expect(Evenements.slug).toBe('evenements')
  })

  describe('Access Control', () => {
    const { access } = Evenements

    it('allows read access to everyone', () => {
      // @ts-expect-error - testing the boolean return
      expect(access?.read?.({})).toBe(true)
    })

    describe('Create Access', () => {
      it('denies access to unauthenticated users', () => {
        // @ts-expect-error - testing the boolean return with partial payload
        expect(access?.create?.({ req: {} })).toBe(false)
      })

      it('allows access to super-admin', () => {
        // @ts-expect-error - testing the boolean return with partial payload
        expect(access?.create?.({ req: { user: { role: 'super-admin' } } })).toBe(true)
      })

      it('allows access to pretre', () => {
        // @ts-expect-error - testing the boolean return with partial payload
        expect(access?.create?.({ req: { user: { role: 'pretre' } } })).toBe(true)
      })

      it('allows access to contributeur', () => {
        // @ts-expect-error - testing the boolean return with partial payload
        expect(access?.create?.({ req: { user: { role: 'contributeur' } } })).toBe(true)
      })

      it('denies access to normal users', () => {
        // @ts-expect-error - testing the boolean return with partial payload
        expect(access?.create?.({ req: { user: { role: 'utilisateur' } } })).toBe(false)
      })
    })

    describe('Update Access', () => {
      it('denies access to unauthenticated users', () => {
        // @ts-expect-error - testing the boolean return with partial payload
        expect(access?.update?.({ req: {} })).toBe(false)
      })

      it('allows access to super-admin', () => {
        // @ts-expect-error - testing the boolean return with partial payload
        expect(access?.update?.({ req: { user: { role: 'super-admin' } } })).toBe(true)
      })

      it('checks validateParoisseContrib for contributeur', () => {
        const result = access?.update?.({
          req: { user: { role: 'contributeur', paroissesContrib: [1, 2] } as any },
        } as any)
        expect(result).toEqual({ paroisses: { in: [1, 2] } })
      })
    })

    describe('Delete Access', () => {
      it('denies access to unauthenticated users', () => {
        // @ts-expect-error - testing the boolean return with partial payload
        expect(access?.delete?.({ req: {} })).toBe(false)
      })

      it('allows access to super-admin', () => {
        // @ts-expect-error - testing the boolean return with partial payload
        expect(access?.delete?.({ req: { user: { role: 'super-admin' } } })).toBe(true)
      })

      it('denies access to contributeur', () => {
        // @ts-expect-error - testing the boolean return with partial payload
        expect(access?.delete?.({ req: { user: { role: 'contributeur' } } })).toBe(false)
      })
    })
  })
})
