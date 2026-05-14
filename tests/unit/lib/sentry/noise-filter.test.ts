import { describe, expect, test } from 'vitest'
import { IGNORED_ERRORS, DENIED_URLS, noiseFilterBeforeSend } from '@/lib/sentry/noise-filter'

describe('IGNORED_ERRORS', () => {
  test('contient NEXT_REDIRECT', () => {
    expect(IGNORED_ERRORS).toContain('NEXT_REDIRECT')
  })

  test('contient ResizeObserver patterns', () => {
    expect(IGNORED_ERRORS.some((e) => String(e).includes('ResizeObserver'))).toBe(true)
  })

  test('contient des RegExp', () => {
    const regexps = IGNORED_ERRORS.filter((e) => e instanceof RegExp)
    expect(regexps.length).toBeGreaterThan(0)
  })
})

describe('DENIED_URLS', () => {
  test('rejette chrome-extension', () => {
    const re = DENIED_URLS.find((r) => r.source.includes('chrome-extension'))
    expect(re?.test('chrome-extension://abc/script.js')).toBe(true)
  })

  test('rejette moz-extension', () => {
    const re = DENIED_URLS.find((r) => r.source.includes('moz-extension'))
    expect(re?.test('moz-extension://abc/script.js')).toBe(true)
  })

  test('ne rejette pas une URL normale', () => {
    for (const re of DENIED_URLS) {
      expect(re.test('https://example.com/app.js')).toBe(false)
    }
  })
})

describe('noiseFilterBeforeSend', () => {
  test('drop event avec stack frame extension chrome', () => {
    const event = {
      exception: {
        values: [
          {
            stacktrace: {
              frames: [{ filename: 'chrome-extension://abc/inject.js' }],
            },
          },
        ],
      },
    } as any
    expect(noiseFilterBeforeSend(event)).toBeNull()
  })

  test('drop event avec stack frame moz-extension', () => {
    const event = {
      exception: {
        values: [
          {
            stacktrace: {
              frames: [{ filename: 'moz-extension://abc/script.js' }],
            },
          },
        ],
      },
    } as any
    expect(noiseFilterBeforeSend(event)).toBeNull()
  })

  test('conserve event legit sans extension', () => {
    const event = {
      exception: {
        values: [
          {
            type: 'TypeError',
            value: 'Cannot read property',
            stacktrace: {
              frames: [{ filename: 'https://example.com/app.js' }],
            },
          },
        ],
      },
    } as any
    const result = noiseFilterBeforeSend(event)
    expect(result).not.toBeNull()
    expect(result?.exception?.values?.[0]?.type).toBe('TypeError')
  })

  test('retourne null si event null', () => {
    expect(noiseFilterBeforeSend(null as any)).toBeNull()
  })

  test('conserve event legit NEXT_REDIRECT (déjà filtré par ignoreErrors, pas par noiseFilter)', () => {
    // noiseFilterBeforeSend ne filtre PAS NEXT_REDIRECT — c'est scrubEvent qui le fait
    const event = {
      exception: {
        values: [
          {
            type: 'NEXT_REDIRECT',
            value: 'NEXT_REDIRECT',
            stacktrace: { frames: [{ filename: 'https://example.com/app.js' }] },
          },
        ],
      },
    } as any
    const result = noiseFilterBeforeSend(event)
    expect(result).not.toBeNull()
    expect(result?.exception?.values?.[0]?.type).toBe('NEXT_REDIRECT')
  })
})
