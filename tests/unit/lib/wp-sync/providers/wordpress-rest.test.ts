import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createWordPressRestProvider } from '../../../../../lib/wp-sync/providers/wordpress-rest'

vi.mock('../../../../../lib/env', () => ({
  getEnv: () => ({
    WP_BASE_URL: 'https://wp.example.com/wp-json/wp/v2',
    WP_APP_USER: 'bot',
    WP_APP_PASSWORD: 'secret',
    WP_JWT_TOKEN: undefined,
    WP_BASIC_USER: undefined,
    WP_BASIC_PASSWORD: undefined,
  }),
}))

describe('wordpress-rest provider', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('create retourne wpPostId et wpUrl sur HTTP 201', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      status: 201,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: () => Promise.resolve({ id: 42, link: 'https://wp.example.com/post/42' }),
    })

    const provider = createWordPressRestProvider('application-password')
    const result = await provider.create({
      title: 'Test',
      content: '<p>Test</p>',
      canonicalSource: 'http://localhost/annonces/test',
      sourceType: 'annonce',
      sourceParoisseSlug: 'bethleem',
    })

    expect(result.wpPostId).toBe('42')
    expect(result.wpUrl).toBe('https://wp.example.com/post/42')
    expect(result.httpStatus).toBe(201)
  })

  it('update retourne résultat sur HTTP 200', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      status: 200,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: () => Promise.resolve({ id: 42, link: 'https://wp.example.com/post/42' }),
    })

    const provider = createWordPressRestProvider('application-password')
    const result = await provider.update('42', {
      title: 'Updated',
      content: '<p>Updated</p>',
      canonicalSource: 'http://localhost/annonces/test',
      sourceType: 'annonce',
      sourceParoisseSlug: 'bethleem',
    })

    expect(result.wpPostId).toBe('42')
  })

  it('update recrée le post si WP retourne 404', async () => {
    const fetchMock = vi.fn()
    fetchMock
      .mockResolvedValueOnce({
        status: 404,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: () => Promise.resolve({ message: 'Not found' }),
      })
      .mockResolvedValueOnce({
        status: 201,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: () => Promise.resolve({ id: 99, link: 'https://wp.example.com/post/99' }),
      })
    global.fetch = fetchMock

    const provider = createWordPressRestProvider('application-password')
    const result = await provider.update('42', {
      title: 'Updated',
      content: '<p>Updated</p>',
      canonicalSource: 'http://localhost/annonces/test',
      sourceType: 'annonce',
      sourceParoisseSlug: 'bethleem',
    })

    expect(result.wpPostId).toBe('99')
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('create lance une erreur sur 4xx', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      status: 403,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: () => Promise.resolve({ message: 'Forbidden' }),
    })

    const provider = createWordPressRestProvider('application-password')
    await expect(
      provider.create({
        title: 'Test',
        content: '<p>Test</p>',
        canonicalSource: 'http://localhost/annonces/test',
        sourceType: 'annonce',
        sourceParoisseSlug: 'bethleem',
      }),
    ).rejects.toThrow('HTTP 403')
  })

  it('create lance une erreur sur 5xx', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      status: 502,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: () => Promise.resolve({ message: 'Bad Gateway' }),
    })

    const provider = createWordPressRestProvider('application-password')
    await expect(
      provider.create({
        title: 'Test',
        content: '<p>Test</p>',
        canonicalSource: 'http://localhost/annonces/test',
        sourceType: 'annonce',
        sourceParoisseSlug: 'bethleem',
      }),
    ).rejects.toThrow('HTTP 502')
  })

  it('delete résout sans erreur sur 204', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      status: 204,
      headers: new Headers(),
      text: () => Promise.resolve(''),
    })

    const provider = createWordPressRestProvider('application-password')
    await expect(provider.delete('42')).resolves.toBeUndefined()
  })

  it('healthCheck retourne ok si WP répond', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
    })

    const provider = createWordPressRestProvider('application-password')
    const health = await provider.healthCheck()
    expect(health.ok).toBe(true)
    expect(health.latencyMs).toBeGreaterThanOrEqual(0)
  })

  it('healthCheck retourne not ok si WP ne répond pas', async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error('Network error'))

    const provider = createWordPressRestProvider('application-password')
    const health = await provider.healthCheck()
    expect(health.ok).toBe(false)
  })
})
