import { describe, it, expect } from 'vitest'

import { noopProvider } from '../../../../../lib/dons/providers/noop-provider'

describe('lib/dons/providers/noop-provider', () => {
  it('name est "noop"', () => {
    expect(noopProvider.name).toBe('noop')
  })

  it('fetchActiveCampagnes retourne []', async () => {
    const result = await noopProvider.fetchActiveCampagnes()
    expect(result).toEqual([])
  })

  it('healthCheck retourne ok=true, latencyMs=0', async () => {
    const result = await noopProvider.healthCheck()
    expect(result).toEqual({ ok: true, latencyMs: 0 })
  })
})
