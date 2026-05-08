/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-argument */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { notifyIntentionWorkflow } from '@/hooks/notifyIntentionWorkflow'
import { logger } from '@/lib/logger'

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
  },
}))

describe('notifyIntentionWorkflow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should not log anything on create operation', async () => {
    const doc = { id: 1, statut: 'pending' }
    await notifyIntentionWorkflow({ doc, previousDoc: null, operation: 'create' } as any)
    expect(logger.info).not.toHaveBeenCalled()
  })

  it('should log intention_approved when status changes to approved', async () => {
    const previousDoc = { id: 1, statut: 'pending' }
    const doc = { id: 1, statut: 'approved' }
    
    await notifyIntentionWorkflow({ doc, previousDoc, operation: 'update' } as any)
    
    expect(logger.info).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'intention_approved', targetId: 1 }),
      expect.any(String)
    )
  })

  it('should log intention_rejected when status changes to rejected', async () => {
    const previousDoc = { id: 1, statut: 'pending' }
    const doc = { id: 1, statut: 'rejected' }
    
    await notifyIntentionWorkflow({ doc, previousDoc, operation: 'update' } as any)
    
    expect(logger.info).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'intention_rejected', targetId: 1 }),
      expect.any(String)
    )
  })

  it('should not log when status does not change', async () => {
    const previousDoc = { id: 1, statut: 'pending' }
    const doc = { id: 1, statut: 'pending' }
    
    await notifyIntentionWorkflow({ doc, previousDoc, operation: 'update' } as any)
    
    expect(logger.info).not.toHaveBeenCalled()
  })
})
