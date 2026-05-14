import { describe, expect, test, beforeEach, afterEach } from 'vitest'
import { tracesSampler } from '@/lib/sentry/sampler'

describe('tracesSampler', () => {
  const originalEnv = process.env

  beforeEach(() => {
    process.env = { ...originalEnv }
  })

  afterEach(() => {
    process.env = originalEnv
  })

  test('dev → 0', () => {
    process.env.SENTRY_ENVIRONMENT = 'development'
    expect(tracesSampler({})).toBe(0)
  })

  test('test → 0', () => {
    process.env.SENTRY_ENVIRONMENT = 'test'
    expect(tracesSampler({})).toBe(0)
  })

  test('preview → 1.0', () => {
    process.env.SENTRY_ENVIRONMENT = 'preview'
    expect(tracesSampler({})).toBe(1.0)
  })

  test('production + critical attribute → 1.0', () => {
    process.env.SENTRY_ENVIRONMENT = 'production'
    expect(tracesSampler({ attributes: { critical: true } })).toBe(1.0)
  })

  test('production + critical op mission.take → 1.0', () => {
    process.env.SENTRY_ENVIRONMENT = 'production'
    expect(tracesSampler({ op: 'mission.take' })).toBe(1.0)
  })

  test('production + critical op auth.login → 1.0', () => {
    process.env.SENTRY_ENVIRONMENT = 'production'
    expect(tracesSampler({ op: 'auth.login' })).toBe(1.0)
  })

  test('production + non-critical → 0.1', () => {
    process.env.SENTRY_ENVIRONMENT = 'production'
    expect(tracesSampler({ op: 'http.request' })).toBe(0.1)
  })

  test('production + default → 0.1', () => {
    process.env.SENTRY_ENVIRONMENT = 'production'
    expect(tracesSampler({})).toBe(0.1)
  })
})
