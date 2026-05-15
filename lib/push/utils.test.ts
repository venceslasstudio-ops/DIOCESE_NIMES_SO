import { describe, it, expect } from 'vitest'
import { urlBase64ToUint8Array, hashEndpoint, endpointPrefix } from './utils'

describe('urlBase64ToUint8Array', () => {
  it('devrait convertir une clé base64url en Uint8Array', () => {
    const input =
      'BLHxR2iQvYyq4z9K1FXGqPnTjLmVwXyZAbCdEfGhIjKlMnOpQrStUvWxYz1234567890abcdefABCDEabcdefgh'
    const result = urlBase64ToUint8Array(input)
    expect(result).toBeInstanceOf(Uint8Array)
    expect(result.length).toBeGreaterThan(0)
  })
})

describe('hashEndpoint', () => {
  it('devrait retourner 12 caractères hex', async () => {
    const hash = await hashEndpoint('https://fcm.googleapis.com/fcm/send/test-123')
    expect(hash).toMatch(/^[a-f0-9]{12}$/)
  })

  it('devrait être déterministe', async () => {
    const endpoint = 'https://example.com/push/abc'
    const h1 = await hashEndpoint(endpoint)
    const h2 = await hashEndpoint(endpoint)
    expect(h1).toBe(h2)
  })

  it('devrait différer pour des endpoints différents', async () => {
    const h1 = await hashEndpoint('https://a.com/1')
    const h2 = await hashEndpoint('https://b.com/2')
    expect(h1).not.toBe(h2)
  })
})

describe('endpointPrefix', () => {
  it('devrait retourner 40 premiers caractères', () => {
    const endpoint = 'https://fcm.googleapis.com/fcm/send/very-long-endpoint-id'
    const prefix = endpointPrefix(endpoint)
    expect(prefix.length).toBeLessThanOrEqual(40)
    expect(endpoint.startsWith(prefix)).toBe(true)
  })
})
