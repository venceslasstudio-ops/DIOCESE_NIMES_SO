import { describe, expect, test, vi } from 'vitest'
import { withAction } from '@/lib/sentry/with-action'

vi.mock('@sentry/nextjs', () => ({
  captureException: vi.fn(),
}))

vi.mock('@/lib/env', () => ({
  getEnv: vi.fn(() => ({ SENTRY_ENABLED: true })),
}))

import * as Sentry from '@sentry/nextjs'

describe('withAction', () => {
  const captureExceptionMock = vi.mocked(Sentry.captureException)

  test('retourne le résultat si pas derreur', async () => {
    const result = await withAction('test.action', async () => 'ok')
    expect(result).toBe('ok')
    expect(captureExceptionMock).not.toHaveBeenCalled()
  })

  test('captureException + re-throw sur erreur', async () => {
    const error = new Error('boom')
    const promise = withAction('test.action', async () => {
      throw error
    })

    await expect(promise).rejects.toThrow('boom')
    expect(captureExceptionMock).toHaveBeenCalledWith(
      error,
      expect.objectContaining({
        tags: expect.objectContaining({ action: 'test.action' }),
      }),
    )
  })

  test('ajoute paroisseSlug dans les tags si fourni', async () => {
    const error = new Error('fail')
    const promise = withAction(
      'mission.take',
      async () => {
        throw error
      },
      { paroisseSlug: 'saint-pierre' },
    )

    await expect(promise).rejects.toThrow('fail')
    expect(captureExceptionMock).toHaveBeenCalledWith(
      error,
      expect.objectContaining({
        tags: expect.objectContaining({
          action: 'mission.take',
          paroisseSlug: 'saint-pierre',
        }),
      }),
    )
  })

  test('capture une valeur non-Error (object) en la wrappant', async () => {
    captureExceptionMock.mockClear()
    const thrown = { message: 'object-error' }
    const promise = withAction('test.action', async () => {
      // eslint-disable-next-line @typescript-eslint/only-throw-error
      throw thrown
    })

    await expect(promise).rejects.toBe(thrown)
    expect(captureExceptionMock).toHaveBeenCalled()
    const capturedArg = captureExceptionMock.mock.calls[0]?.[0]
    expect(capturedArg).toBeInstanceOf(Error)
    expect((capturedArg as Error).message).toBe('[object Object]')
  })
})
