import { describe, it, expect, beforeEach, vi } from 'vitest'
import { safeFetch, SafeFetchError, getAllowedHosts } from '@/lib/security/safe-fetch'

vi.mock('@/lib/env', () => ({
  getEnv: () => ({
    SSRF_ALLOWED_HOSTS: 'api.aelf.org,example.com',
  }),
}))

describe('lib/security/safe-fetch', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('allowliste un host autorisé', async () => {
    global.fetch = vi.fn().mockResolvedValue(new Response('ok'))
    await safeFetch('https://api.aelf.org/foo')
    expect(fetch).toHaveBeenCalledWith('https://api.aelf.org/foo', undefined)
  })

  it('bloque un host non allowlisté', async () => {
    await expect(safeFetch('https://evil.com/foo')).rejects.toThrow(SafeFetchError)
  })

  it('bloque les IPs privées', async () => {
    await expect(safeFetch('http://127.0.0.1/admin')).rejects.toThrow(SafeFetchError)
    await expect(safeFetch('http://10.0.0.1/secret')).rejects.toThrow(SafeFetchError)
    await expect(safeFetch('http://192.168.1.1/router')).rejects.toThrow(SafeFetchError)
    await expect(safeFetch('http://169.254.169.254/metadata')).rejects.toThrow(SafeFetchError)
  })

  it('bloque les protocoles non http/https', async () => {
    await expect(safeFetch('ftp://example.com/file')).rejects.toThrow(SafeFetchError)
    await expect(safeFetch('file:///etc/passwd')).rejects.toThrow(SafeFetchError)
  })

  it('bloque une URL invalide', async () => {
    await expect(safeFetch('not-a-url')).rejects.toThrow(SafeFetchError)
  })

  it('getAllowedHosts retourne la liste', () => {
    expect(getAllowedHosts()).toEqual(['api.aelf.org', 'example.com'])
  })
})
