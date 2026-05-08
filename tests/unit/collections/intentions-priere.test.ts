/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { checkBadwordsIntention } from '@/hooks/checkBadwordsIntention'

// Mock the logger to avoid console spam
vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    error: vi.fn(),
  },
}))

describe('checkBadwordsIntention', () => {
  let mockReq: any

  beforeEach(() => {
    mockReq = {
      payload: {
        findGlobal: vi.fn().mockResolvedValue({
          actif: true,
          mots: [{ mot: 'merde' }, { mot: 'putain' }],
        }),
      },
    }
    vi.clearAllMocks()
  })

  it('should return data unmodified if global badword list is inactive', async () => {
    mockReq.payload.findGlobal.mockResolvedValueOnce({ actif: false, mots: [{ mot: 'merde' }] })
    
    const data = { texte: 'Ceci est de la merde.', statut: 'approved' }
    const result = await checkBadwordsIntention({ data, req: mockReq } as any)
    
    expect(result.statut).toBe('approved')
    expect(result.flaggedForModeration).toBeUndefined()
  })

  it('should flag the intention and set status to pending if badword is found', async () => {
    const data = { texte: 'Ceci est de la merde.', statut: 'approved' }
    const result = await checkBadwordsIntention({ data, req: mockReq } as any)
    
    expect(result.statut).toBe('pending')
    expect(result.flaggedForModeration).toBe(true)
  })

  it('should not flag if the text is clean', async () => {
    const data = { texte: 'Une belle prière pour la paix.', statut: 'approved' }
    const result = await checkBadwordsIntention({ data, req: mockReq } as any)
    
    expect(result.statut).toBe('approved')
    expect(result.flaggedForModeration).toBeUndefined()
  })

  it('should handle extremely long text by forcing manual verification', async () => {
    // Generate text > 5000 chars
    const longText = 'a'.repeat(5001)
    const data = { texte: longText, statut: 'approved' }
    
    const result = await checkBadwordsIntention({ data, req: mockReq } as any)
    
    // Fallback to manual verification
    expect(result.statut).toBe('pending')
    expect(result.flaggedForModeration).toBe(true)
  })

  it('should return data as-is if data is undefined', async () => {
    const result = await checkBadwordsIntention({ data: undefined, req: mockReq } as any)
    expect(result).toBeUndefined()
  })
})
