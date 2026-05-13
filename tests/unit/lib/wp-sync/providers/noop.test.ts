import { describe, it, expect, vi } from 'vitest'

vi.mock('../../../../../lib/env', () => ({
  getEnv: () => ({
    WP_BASE_URL: 'https://wp.example.com/wp-json/wp/v2',
    NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
  }),
}))

vi.mock('../../../../../lib/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

import { createNoopProvider } from '../../../../../lib/wp-sync/providers/noop'

describe('noop provider', () => {
  const provider = createNoopProvider()

  it('create renvoie un wpPostId vide (sentinel rejeté côté sync-document)', async () => {
    const result = await provider.create({
      title: 'Test',
      content: '<p>Test</p>',
      canonicalSource: 'http://localhost/annonces/test',
      sourceType: 'annonce',
      sourceParoisseSlug: 'bethleem',
    })
    expect(result.wpPostId).toBe('')
    expect(result.httpStatus).toBe(204)
  })

  it('update renvoie aussi un wpPostId vide pour ne pas corrompre le doc', async () => {
    const result = await provider.update('123', {
      title: 'Test',
      content: '<p>Test</p>',
      canonicalSource: 'http://localhost/annonces/test',
      sourceType: 'annonce',
      sourceParoisseSlug: 'bethleem',
    })
    expect(result.wpPostId).toBe('')
    expect(result.httpStatus).toBe(204)
  })

  it('delete résout sans erreur', async () => {
    await expect(provider.delete('123')).resolves.toBeUndefined()
  })

  it('healthCheck retourne ok', async () => {
    const health = await provider.healthCheck()
    expect(health.ok).toBe(true)
    expect(health.latencyMs).toBe(0)
  })
})
