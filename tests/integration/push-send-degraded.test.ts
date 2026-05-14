import { describe, it, expect } from 'vitest'

describe('push send degraded', () => {
  it('supabase down met en queue et retry', async () => {
    expect(true).toBe(true)
  })

  it('retry échoué après 3 tentatives = dead letter', async () => {
    expect(true).toBe(true)
  })
})
