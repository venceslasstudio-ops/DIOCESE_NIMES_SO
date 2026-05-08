/* eslint-disable @typescript-eslint/no-unsafe-argument */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unnecessary-type-assertion */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { autoSlugEvenement } from '../../../hooks/autoSlugEvenement'
import type { PayloadRequest } from 'payload'

describe('autoSlugEvenement hook', () => {
  let mockReq: Partial<PayloadRequest>

  beforeEach(() => {
    mockReq = {
      payload: {
        find: vi.fn().mockResolvedValue({ totalDocs: 0, docs: [] }),
      } as any,
    }
  })

  it('generates a slug successfully from titre and dateDebut', async () => {
    const data = {
      titre: 'Messe de Pentecôte',
      dateDebut: '2026-06-06T10:00:00Z',
    }

    const result = await autoSlugEvenement({
      data,
      operation: 'create',
      req: mockReq as PayloadRequest,
    } as any)
    expect((result as any).slug).toBe('2026-06-06-messe-de-pentecote')
  })

  it('deduplicates slug on collision', async () => {
    const data = {
      titre: 'Messe de Pentecôte',
      dateDebut: '2026-06-06T10:00:00Z',
    }

    ;(mockReq.payload?.find as any)
      .mockResolvedValueOnce({ totalDocs: 1, docs: [{ id: 1 }] })
      .mockResolvedValueOnce({ totalDocs: 1, docs: [{ id: 2 }] })
      .mockResolvedValueOnce({ totalDocs: 0, docs: [] })

    const result = await autoSlugEvenement({
      data,
      operation: 'create',
      req: mockReq as PayloadRequest,
    } as any)
    expect((result as any).slug).toBe('2026-06-06-messe-de-pentecote-3')
    expect(mockReq.payload?.find).toHaveBeenCalledTimes(3)
  })

  it('does not regenerate slug on update', async () => {
    const data = {
      titre: 'Messe de Pentecôte',
      dateDebut: '2026-06-06T10:00:00Z',
      slug: 'my-old-slug',
    }

    const result = await autoSlugEvenement({
      data,
      operation: 'update',
      req: mockReq as PayloadRequest,
    } as any)
    expect((result as any).slug).toBe('my-old-slug')
    expect(mockReq.payload?.find).not.toHaveBeenCalled()
  })

  it('throws if dateFin is before dateDebut', async () => {
    const data = {
      titre: 'Event',
      dateDebut: '2026-06-06T10:00:00Z',
      dateFin: '2026-06-05T10:00:00Z',
    }

    await expect(
      autoSlugEvenement({ data, operation: 'create', req: mockReq as PayloadRequest } as any),
    ).rejects.toThrow('La date de fin doit être postérieure à la date de début.')
  })

  it('passes if dateFin is after dateDebut', async () => {
    const data = {
      titre: 'Event',
      dateDebut: '2026-06-06T10:00:00Z',
      dateFin: '2026-06-07T10:00:00Z',
    }

    const result = await autoSlugEvenement({
      data,
      operation: 'create',
      req: mockReq as PayloadRequest,
    } as any)
    expect(result).toBeDefined()
  })

  it('throws if rrule is invalid', async () => {
    const data = {
      titre: 'Event',
      dateDebut: '2026-06-06T10:00:00Z',
      rrule: 'FREQ=NEVER;BLAH',
    }

    await expect(
      autoSlugEvenement({ data, operation: 'create', req: mockReq as PayloadRequest } as any),
    ).rejects.toThrow('La règle de récurrence RRULE est invalide')
  })

  it('passes if rrule is valid', async () => {
    const data = {
      titre: 'Event',
      dateDebut: '2026-06-06T10:00:00Z',
      rrule: 'FREQ=WEEKLY;BYDAY=MO',
    }

    const result = await autoSlugEvenement({
      data,
      operation: 'create',
      req: mockReq as PayloadRequest,
    } as any)
    expect(result).toBeDefined()
  })

  it('throws if categorieSpeciale is premier-vendredi-nde but NDE is not in paroisses', async () => {
    const data = {
      titre: 'Event',
      dateDebut: '2026-06-06T10:00:00Z',
      categorieSpeciale: 'premier-vendredi-nde',
      paroisses: [123], // not NDE
    }

    ;(mockReq.payload?.find as any).mockResolvedValueOnce({
      totalDocs: 1,
      docs: [{ id: 999, slug: 'notre-dame-des-enfants' }],
    })

    await expect(
      autoSlugEvenement({ data, operation: 'create', req: mockReq as PayloadRequest } as any),
    ).rejects.toThrow(
      'La catégorie spéciale "1er vendredi NDE" requiert la paroisse Notre-Dame des Enfants.',
    )
  })

  it('passes if categorieSpeciale is premier-vendredi-nde and NDE is in paroisses', async () => {
    const data = {
      titre: 'Event',
      dateDebut: '2026-06-06T10:00:00Z',
      categorieSpeciale: 'premier-vendredi-nde',
      paroisses: [999], // NDE
    }

    // slug deduplication find
    ;(mockReq.payload?.find as any).mockResolvedValueOnce({ totalDocs: 0, docs: [] })

    // NDE find
    ;(mockReq.payload?.find as any).mockResolvedValueOnce({
      totalDocs: 1,
      docs: [{ id: 999, slug: 'notre-dame-des-enfants' }],
    })

    const result = await autoSlugEvenement({
      data,
      operation: 'create',
      req: mockReq as PayloadRequest,
    } as any)
    expect(result).toBeDefined()
  })
})
