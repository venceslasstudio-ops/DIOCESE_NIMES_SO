import { describe, it, expect, vi, beforeEach } from 'vitest'
import { revalidateTag } from 'next/cache'
import { cacheTag, collectionTags, revalidateCollection } from './cache'

describe('cacheTag', () => {
  it('retourne la collection seule sans identifier', () => {
    expect(cacheTag('paroisses')).toBe('paroisses')
  })

  it('retourne collection:identifier quand identifier fourni', () => {
    expect(cacheTag('paroisses', 'bethleem')).toBe('paroisses:bethleem')
  })

  it('retourne collection:id pour des ids numériques stringifiés', () => {
    expect(cacheTag('annonces', '42')).toBe('annonces:42')
  })
})

describe('collectionTags', () => {
  it('retourne un tableau avec le tag de collection seul', () => {
    expect(collectionTags('paroisses')).toEqual(['paroisses'])
  })

  it('retourne collection + collection:identifier quand identifier fourni', () => {
    expect(collectionTags('paroisses', 'bethleem')).toEqual(['paroisses', 'paroisses:bethleem'])
  })

  it('retourne toujours le tag bare en premier', () => {
    const tags = collectionTags('annonces', '1')
    expect(tags[0]).toBe('annonces')
  })
})

describe('revalidateCollection', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('appelle revalidateTag avec la collection', () => {
    revalidateCollection('paroisses')
    expect(revalidateTag).toHaveBeenCalledWith('paroisses')
  })

  it('appelle revalidateTag aussi avec collection:identifier', () => {
    revalidateCollection('paroisses', 'bethleem')
    expect(revalidateTag).toHaveBeenCalledWith('paroisses')
    expect(revalidateTag).toHaveBeenCalledWith('paroisses:bethleem')
  })

  it("n'appelle pas revalidateTag deux fois si pas d'identifier", () => {
    revalidateCollection('annonces')
    expect(revalidateTag).toHaveBeenCalledTimes(1)
  })
})
