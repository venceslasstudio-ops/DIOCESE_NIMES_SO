import { describe, it, expect, vi } from 'vitest'

describe('/api/globals/legal-versions', () => {
  it('exposes current legal versions', async () => {
    // This is a minimal smoke test ; the real integration requires Payload + DB.
    // We verify the module loads and the handler signature is correct.
    const mod = await import('@/app/api/globals/legal-versions/route')
    expect(typeof mod.GET).toBe('function')
  })
})
