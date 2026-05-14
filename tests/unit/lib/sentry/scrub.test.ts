import { describe, expect, test, vi, beforeEach, afterEach } from 'vitest'
import { scrubEvent, scrubBreadcrumb } from '@/lib/sentry/scrub'

describe('scrubEvent', () => {
  test('1. supprime les cookies', () => {
    const event = {
      request: { cookies: { session: 'abc' }, url: 'https://example.com' },
    } as any
    const result = scrubEvent(event)
    expect(result?.request).not.toHaveProperty('cookies')
  })

  test('2. supprime le header authorization', () => {
    const event = {
      request: {
        headers: { authorization: 'Bearer token123', 'content-type': 'application/json' },
      },
    } as any
    const result = scrubEvent(event)
    expect(result?.request?.headers).not.toHaveProperty('authorization')
    expect(result?.request?.headers).toHaveProperty('content-type')
  })

  test('3. supprime le header set-cookie', () => {
    const event = {
      request: { headers: { 'set-cookie': 'sid=xxx', 'x-custom': 'ok' } },
    } as any
    const result = scrubEvent(event)
    expect(result?.request?.headers).not.toHaveProperty('set-cookie')
    expect(result?.request?.headers).toHaveProperty('x-custom')
  })

  test('4. retire token=xxx de l URL', () => {
    const event = {
      request: { url: 'https://example.com/api?token=secret&foo=bar' },
    } as any
    const result = scrubEvent(event)
    expect(result?.request?.url).not.toContain('token=')
    expect(result?.request?.url).toContain('foo=bar')
  })

  test('5. retire magicLink=xxx de l URL', () => {
    const event = {
      request: { url: 'https://example.com/auth?magicLink=abc123' },
    } as any
    const result = scrubEvent(event)
    expect(result?.request?.url).not.toContain('magicLink=')
  })

  test('6. email dans message → [email]', () => {
    const event = {
      message: 'Contact: john.doe@example.com',
    } as any
    const result = scrubEvent(event)
    expect(result?.message).toBe('Contact: [email]')
  })

  test('7. email dans extra.context profond → [email]', () => {
    const event = {
      extra: { context: { nested: { contact: 'jane@example.com' } } },
    } as any
    const result = scrubEvent(event)
    expect((result as any)?.extra?.context?.nested?.contact).toBe('[email]')
  })

  test('8. event null → null', () => {
    expect(scrubEvent(null as any)).toBeNull()
  })

  test('9. email dans user.email préservé', () => {
    const event = {
      user: { email: 'legit@example.com', id: '123' },
      message: 'hello',
    } as any
    const result = scrubEvent(event)
    expect(result?.user?.email).toBe('legit@example.com')
  })

  test('10. supprime body de extra', () => {
    const event = {
      extra: { body: '{"password":"secret"}', foo: 'bar' },
    } as any
    const result = scrubEvent(event)
    expect(result?.extra).not.toHaveProperty('body')
    expect(result?.extra).toHaveProperty('foo')
  })

  test('11. supprime headers x-supabase-auth', () => {
    const event = {
      request: { headers: { 'x-supabase-auth': 'token', 'x-safe': 'ok' } },
    } as any
    const result = scrubEvent(event)
    expect(result?.request?.headers).not.toHaveProperty('x-supabase-auth')
    expect(result?.request?.headers).toHaveProperty('x-safe')
  })

  test('12. supprime x-cron-secret', () => {
    const event = {
      request: { headers: { 'x-cron-secret': 'shh', accept: 'json' } },
    } as any
    const result = scrubEvent(event)
    expect(result?.request?.headers).not.toHaveProperty('x-cron-secret')
    expect(result?.request?.headers).toHaveProperty('accept')
  })
})

describe('scrubBreadcrumb', () => {
  test('13. filtre breadcrumb fetch messagerie', () => {
    const breadcrumb = {
      category: 'fetch',
      data: { url: 'https://example.com/api/messagerie/send' },
    } as any
    expect(scrubBreadcrumb(breadcrumb)).toBeNull()
  })

  test('14. filtre breadcrumb fetch auth', () => {
    const breadcrumb = {
      category: 'fetch',
      data: { url: 'https://example.com/api/auth/login' },
    } as any
    expect(scrubBreadcrumb(breadcrumb)).toBeNull()
  })

  test('15. conserve breadcrumb fetch non-sensible', () => {
    const breadcrumb = {
      category: 'fetch',
      data: { url: 'https://example.com/api/annonces' },
      message: 'ok',
    } as any
    const result = scrubBreadcrumb(breadcrumb)
    expect(result).not.toBeNull()
    expect(result?.data?.url).toBe('https://example.com/api/annonces')
  })

  test('16. scrub emails dans message breadcrumb', () => {
    const breadcrumb = {
      message: 'Error for user@example.com',
    } as any
    const result = scrubBreadcrumb(breadcrumb)
    expect(result?.message).toBe('Error for [email]')
  })
})
