import { describe, expect, test, vi } from 'vitest'

vi.mock('@/lib/env', () => ({
  getEnv: vi.fn(() => ({
    SENTRY_ENABLED: false,
    SENTRY_DSN: undefined,
  })),
}))

describe('Sentry edge runtime config', () => {
  test('sentry.edge.config.ts peut être importé sans crash', async () => {
    const mod = await import('@/sentry.edge.config')
    expect(mod).toBeDefined()
  })
})
