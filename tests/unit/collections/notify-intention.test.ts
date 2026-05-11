/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-argument */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { notifyIntentionWorkflow } from '@/hooks/notifyIntentionWorkflow'

const mockDispatch = vi.hoisted(() => vi.fn().mockResolvedValue(undefined))
vi.mock('@/lib/notifications/dispatcher', () => ({ dispatch: mockDispatch }))

vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

const makeReq = () => ({ payload: {}, context: {} })

describe('notifyIntentionWorkflow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should not dispatch on create operation', () => {
    const doc = { id: 1, statut: 'pending' }
    notifyIntentionWorkflow({ doc, previousDoc: null, operation: 'create', req: makeReq() } as any)
    expect(mockDispatch).not.toHaveBeenCalled()
  })

  it('should call dispatch when status changes to approved', async () => {
    const previousDoc = { id: 1, statut: 'pending' }
    const doc = { id: 1, statut: 'approved' }
    const req = makeReq()
    notifyIntentionWorkflow({ doc, previousDoc, operation: 'update', req } as any)
    await new Promise((r) => setTimeout(r, 10))
    expect(mockDispatch).toHaveBeenCalledWith(
      req.payload,
      expect.objectContaining({ collection: 'intentions-priere', operation: 'update' }),
    )
  })

  it('should not dispatch when status changes to rejected (not handled)', () => {
    const previousDoc = { id: 1, statut: 'pending' }
    const doc = { id: 1, statut: 'rejected' }
    notifyIntentionWorkflow({ doc, previousDoc, operation: 'update', req: makeReq() } as any)
    expect(mockDispatch).not.toHaveBeenCalled()
  })

  it('should not dispatch when status does not change', () => {
    const previousDoc = { id: 1, statut: 'pending' }
    const doc = { id: 1, statut: 'pending' }
    notifyIntentionWorkflow({ doc, previousDoc, operation: 'update', req: makeReq() } as any)
    expect(mockDispatch).not.toHaveBeenCalled()
  })
})
