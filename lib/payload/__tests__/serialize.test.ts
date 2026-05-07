import { describe, it, expect } from 'vitest'
import { serializeForClient } from '../serialize'

describe('serializeForClient', () => {
  it('convertit Date → ISO string', () => {
    const d = new Date('2024-06-15T12:00:00.000Z')
    expect(serializeForClient(d)).toBe('2024-06-15T12:00:00.000Z')
  })

  it('convertit undefined → null', () => {
    expect(serializeForClient(undefined)).toBeNull()
  })

  it('convertit null → null', () => {
    expect(serializeForClient(null)).toBeNull()
  })

  it('convertit Buffer → base64', () => {
    const buf = Buffer.from('hello')
    expect(serializeForClient(buf)).toBe(buf.toString('base64'))
  })

  it('traverse les tableaux récursivement', () => {
    const d = new Date('2024-01-01T00:00:00.000Z')
    expect(serializeForClient([d, 'foo', undefined])).toEqual([
      '2024-01-01T00:00:00.000Z',
      'foo',
      null,
    ])
  })

  it('traverse les objets récursivement', () => {
    const d = new Date('2024-06-15T00:00:00.000Z')
    expect(serializeForClient({ date: d, name: 'test', nul: undefined })).toEqual({
      date: '2024-06-15T00:00:00.000Z',
      name: 'test',
      nul: null,
    })
  })

  it('détecte les références circulaires → "[Circular]"', () => {
    const obj: Record<string, unknown> = { a: 1 }
    obj.self = obj
    const result = serializeForClient(obj) as Record<string, unknown>
    expect(result.self).toBe('[Circular]')
  })

  it('laisse les primitives string intactes', () => {
    expect(serializeForClient('hello')).toBe('hello')
  })

  it('laisse les primitives number intactes', () => {
    expect(serializeForClient(42)).toBe(42)
  })

  it('laisse les primitives boolean intactes', () => {
    expect(serializeForClient(true)).toBe(true)
  })

  it('convertit Map en tableau de paires', () => {
    const map = new Map([['key', 'val']])
    const result = serializeForClient(map) as unknown as unknown[][]
    expect(result).toEqual([['key', 'val']])
  })

  it('convertit Set en tableau', () => {
    const set = new Set([1, 2, 3])
    const result = serializeForClient(set) as unknown as number[]
    expect(result).toEqual([1, 2, 3])
  })
})
