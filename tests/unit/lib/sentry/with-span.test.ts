import { describe, expect, test, vi, beforeEach, afterEach } from 'vitest'
import { withSpan } from '@/lib/sentry/with-span'
import { getEnv } from '@/lib/env'

vi.mock('@sentry/nextjs', () => ({
  startSpan: vi.fn((_opts, fn) => fn()),
}))

vi.mock('@/lib/env', () => ({
  getEnv: vi.fn(() => ({ SENTRY_ENABLED: true })),
}))

import * as Sentry from '@sentry/nextjs'

describe('withSpan', () => {
  const startSpanMock = vi.mocked(Sentry.startSpan)

  beforeEach(() => {
    startSpanMock.mockClear()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  test('appelle startSpan quand Sentry est activé', async () => {
    const fn = vi.fn().mockResolvedValue('result')
    const result = await withSpan('test', 'test.op', { foo: 'bar' }, fn)

    expect(startSpanMock).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'test', op: 'test.op', attributes: { foo: 'bar' } }),
      fn,
    )
    expect(result).toBe('result')
  })

  test('retourne le résultat de la fonction', async () => {
    const fn = vi.fn().mockResolvedValue(42)
    const result = await withSpan('test', 'op', {}, fn)
    expect(result).toBe(42)
  })

  test('no-op (pas de startSpan) quand Sentry est désactivé', async () => {
    vi.mocked(getEnv).mockReturnValueOnce({ SENTRY_ENABLED: false } as any)
    const fn = vi.fn().mockResolvedValue('disabled')
    const result = await withSpan('test', 'op', {}, fn)

    expect(startSpanMock).not.toHaveBeenCalled()
    expect(result).toBe('disabled')
  })
})
