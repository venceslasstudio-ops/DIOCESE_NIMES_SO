/* eslint-disable @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-assignment */
import { describe, it, expect, beforeEach } from 'vitest'
import { paginate } from './paginate'
import { mockPayload, mockPaginatedResult } from '@/tests/mocks/payload'

const makeDoc = (id: number, createdAt: string) => {
  const idStr = String(id)
  return { id, createdAt, title: `Doc ${idStr}` }
}

describe('paginate', () => {
  let payload: ReturnType<typeof mockPayload>

  beforeEach(() => {
    payload = mockPayload()
  })

  it('retourne docs, nextCursor=null et hasMore=false quand résultats ≤ limit', async () => {
    const docs = [makeDoc(1, '2024-01-01T00:00:00.000Z')]
    // @ts-expect-error mock does not match Payload type
    payload.find.mockResolvedValue(mockPaginatedResult(docs))

    const result = await paginate(payload as never, 'utilisateurs', { limit: 10 })

    expect(result.docs).toHaveLength(1)
    expect(result.hasMore).toBe(false)
    expect(result.nextCursor).toBeNull()
  })

  it('détecte hasMore et calcule nextCursor quand résultats > limit', async () => {
    const docs = Array.from({ length: 11 }, (_, i) => {
      const day = String(i + 1).padStart(2, '0')
      return makeDoc(i + 1, `2024-01-${day}T00:00:00.000Z`)
    })
    // @ts-expect-error mock does not match Payload type
    payload.find.mockResolvedValue(mockPaginatedResult(docs, 100))

    const result = await paginate(payload as never, 'utilisateurs', { limit: 10 })

    expect(result.hasMore).toBe(true)
    expect(result.docs).toHaveLength(10)
    expect(result.nextCursor).not.toBeNull()
    expect(result.nextCursor).toContain('__')
  })

  it('transmet le where à payload.find', async () => {
    // @ts-expect-error mock does not match Payload type
    payload.find.mockResolvedValue(mockPaginatedResult([]))
    const where = { _status: { equals: 'published' } }
    // @ts-expect-error test collection name not in types
    await paginate(payload as never, 'annonces', { where })

    // @ts-expect-error mock does not match Payload type
    const callArg = payload.find.mock.calls[0][0]
    expect(callArg.where).toBeDefined()
  })

  it('passe au moins limit+1 à Payload pour détecter hasMore', async () => {
    // @ts-expect-error mock does not match Payload type
    payload.find.mockResolvedValue(mockPaginatedResult([]))
    // @ts-expect-error test collection name not in types
    await paginate(payload as never, 'annonces', { limit: 5 })

    // @ts-expect-error mock does not match Payload type
    const callArg = payload.find.mock.calls[0][0]
    expect(callArg.limit).toBe(6)
  })

  it('retourne un tableau vide si aucun document', async () => {
    // @ts-expect-error mock does not match Payload type
    payload.find.mockResolvedValue(mockPaginatedResult([]))
    // @ts-expect-error test collection name not in types
    const result = await paginate(payload as never, 'annonces')
    expect(result.docs).toEqual([])
    expect(result.hasMore).toBe(false)
    expect(result.nextCursor).toBeNull()
  })

  it('ignore un cursor invalide (format incorrect)', async () => {
    // @ts-expect-error mock does not match Payload type
    payload.find.mockResolvedValue(mockPaginatedResult([]))
    // @ts-expect-error test collection name not in types
    await paginate(payload as never, 'annonces', { cursor: 'invalid-cursor' })
    // @ts-expect-error mock does not match Payload type
    const callArg = payload.find.mock.calls[0][0]
    // Un cursor invalide → pas de filtre cursorWhere dans le where
    expect(callArg.where).toBeUndefined()
  })
})
