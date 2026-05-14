import { describe, expect, test, vi, beforeEach, afterEach } from 'vitest'

vi.mock('web-vitals', () => ({
  onLCP: vi.fn(),
  onINP: vi.fn(),
  onCLS: vi.fn(),
  onFCP: vi.fn(),
  onTTFB: vi.fn(),
}))

vi.mock('@sentry/nextjs', () => ({
  captureMessage: vi.fn(),
}))

import { reportWebVitals } from '@/lib/observability/web-vitals'
import * as webVitals from 'web-vitals'
import * as Sentry from '@sentry/nextjs'

describe('reportWebVitals', () => {
  let plausibleMock: ReturnType<typeof vi.fn>
  const originalRandom = Math.random
  const originalPathname = window.location.pathname
  const originalHostname = window.location.hostname

  const mockOnLCP = vi.mocked(webVitals.onLCP)
  const mockOnINP = vi.mocked(webVitals.onINP)
  const mockOnCLS = vi.mocked(webVitals.onCLS)
  const mockOnFCP = vi.mocked(webVitals.onFCP)
  const mockOnTTFB = vi.mocked(webVitals.onTTFB)

  beforeEach(() => {
    plausibleMock = vi.fn()
    Object.defineProperty(window, 'plausible', {
      value: plausibleMock,
      writable: true,
      configurable: true,
    })
    Object.defineProperty(window, 'location', {
      value: { pathname: '/test-page', hostname: 'nimes-sud.catholique.fr' },
      writable: true,
      configurable: true,
    })
    Math.random = () => 0.05 // below 0.1 sample rate
    vi.clearAllMocks()
  })

  afterEach(() => {
    Math.random = originalRandom
    Object.defineProperty(window, 'location', {
      value: { pathname: originalPathname, hostname: originalHostname },
      writable: true,
      configurable: true,
    })
  })

  test('enregistre les callbacks sur les 5 métriques', () => {
    reportWebVitals()
    expect(mockOnLCP).toHaveBeenCalledTimes(1)
    expect(mockOnINP).toHaveBeenCalledTimes(1)
    expect(mockOnCLS).toHaveBeenCalledTimes(1)
    expect(mockOnFCP).toHaveBeenCalledTimes(1)
    expect(mockOnTTFB).toHaveBeenCalledTimes(1)
  })

  test('emet vers Plausible avec les bonnes props', () => {
    reportWebVitals()
    const handler = mockOnLCP.mock.calls[0]?.[0] as (metric: {
      name: string
      value: number
    }) => void
    handler({ name: 'LCP', value: 1200.5 })

    expect(plausibleMock).toHaveBeenCalledWith('web-vitals', {
      props: {
        metric: 'LCP',
        value: 1201,
        page: '/test-page',
      },
    })
  })

  test('emet vers Sentry avec level info et extra', async () => {
    reportWebVitals()
    const handler = mockOnCLS.mock.calls[0]?.[0] as (metric: {
      name: string
      value: number
    }) => void
    handler({ name: 'CLS', value: 0.05 })

    await vi.waitFor(() => {
      expect(Sentry.captureMessage).toHaveBeenCalledWith(
        'web-vitals',
        expect.objectContaining({
          level: 'info',
          extra: expect.objectContaining({
            metric: 'CLS',
            value: 0.05,
            page: '/test-page',
          }),
        }),
      )
    })
  })

  test('ne sampled pas en prod si random >= 0.1', () => {
    Math.random = () => 0.15
    reportWebVitals()
    const handler = mockOnFCP.mock.calls[0]?.[0] as (metric: {
      name: string
      value: number
    }) => void
    handler({ name: 'FCP', value: 800 })

    expect(plausibleMock).not.toHaveBeenCalled()
    expect(Sentry.captureMessage).not.toHaveBeenCalled()
  })

  test('sample a 100% en preview (localhost)', () => {
    Object.defineProperty(window, 'location', {
      value: { pathname: '/local', hostname: 'localhost' },
      writable: true,
      configurable: true,
    })
    Math.random = () => 0.95 // > 0.1 but preview = 1.0
    reportWebVitals()
    const handler = mockOnTTFB.mock.calls[0]?.[0] as (metric: {
      name: string
      value: number
    }) => void
    handler({ name: 'TTFB', value: 300 })

    expect(plausibleMock).toHaveBeenCalled()
  })

  test('no-op gracieux si plausible absent', () => {
    Object.defineProperty(window, 'plausible', {
      value: undefined,
      writable: true,
      configurable: true,
    })
    reportWebVitals()
    const handler = mockOnLCP.mock.calls[0]?.[0] as (metric: {
      name: string
      value: number
    }) => void
    expect(() => {
      handler({ name: 'LCP', value: 1000 })
    }).not.toThrow()
  })
})
