import { describe, it, expect } from 'vitest'

import { generateSlug } from '@/lib/profile/generate-slug'

describe('generateSlug', () => {
  it('translates diacritics to ASCII kebab-case', async () => {
    const slug = await generateSlug('Père Jérôme Réau', () => Promise.resolve(false))
    expect(slug).toBe('pere-jerome-reau')
  })

  it('handles simple names', async () => {
    const slug = await generateSlug('Jean Dupont', () => Promise.resolve(false))
    expect(slug).toBe('jean-dupont')
  })

  it('appends suffix on collision', async () => {
    let calls = 0
    const slug = await generateSlug('Jean Dupont', () => {
      calls += 1
      return Promise.resolve(calls === 1)
    })
    expect(slug).toBe('jean-dupont-2')
  })

  it('increments suffix until unique', async () => {
    let calls = 0
    const slug = await generateSlug('Jean Dupont', () => {
      calls += 1
      return Promise.resolve(calls < 3)
    })
    expect(slug).toBe('jean-dupont-3')
  })

  it('is idempotent when name is the same and no collision', async () => {
    const slug1 = await generateSlug('Marie Curie', () => Promise.resolve(false))
    const slug2 = await generateSlug('Marie Curie', () => Promise.resolve(false))
    expect(slug1).toBe(slug2)
  })

  it('strips extra spaces and special chars', async () => {
    const slug = await generateSlug('  Père  Jean-Baptiste  ', () => Promise.resolve(false))
    expect(slug).toBe('pere-jean-baptiste')
  })
})
