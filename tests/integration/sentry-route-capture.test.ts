import { describe, expect, test, vi } from 'vitest'

vi.mock('@sentry/nextjs', () => ({
  init: vi.fn(),
  captureException: vi.fn(),
  setMeasurement: vi.fn(),
  startSpan: vi.fn((_opts, fn) => fn()),
  replayIntegration: vi.fn(() => ({ name: 'Replay' })),
  browserTracingIntegration: vi.fn(() => ({ name: 'BrowserTracing' })),
}))

vi.mock('@/lib/sentry/is-enabled', () => ({
  isSentryEnabled: vi.fn(() => true),
}))

import * as Sentry from '@sentry/nextjs'
import { withSpan } from '@/lib/sentry/with-span'
import { withAction } from '@/lib/sentry/with-action'

describe('Sentry route capture (integration)', () => {
  const captureExceptionMock = vi.mocked(Sentry.captureException)

  test('withSpan wrapper appelle startSpan', async () => {
    const fn = vi.fn().mockResolvedValue('done')
    await withSpan('integration-test', 'http.request', {}, fn)
    expect(Sentry.startSpan).toHaveBeenCalled()
  })

  test('withAction capture une erreur et la re-throw', async () => {
    captureExceptionMock.mockClear()
    const err = new Error('route fail')
    await expect(
      withAction('api.test', async () => {
        throw err
      }),
    ).rejects.toThrow('route fail')
    expect(captureExceptionMock).toHaveBeenCalledWith(
      err,
      expect.objectContaining({ tags: expect.objectContaining({ action: 'api.test' }) }),
    )
  })
})
