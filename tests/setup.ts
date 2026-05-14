// Provide minimal env vars required by lib/env.ts Zod schema so any module
// that imports `getEnv()` (logger, hooks, route handlers) loads cleanly in tests.
process.env.DATABASE_URL ??= 'postgresql://postgres:postgres@localhost:5432/test'
process.env.PAYLOAD_SECRET ??= 'test-payload-secret-at-least-32-chars-long-abcd'
process.env.NEXT_PUBLIC_SITE_URL ??= 'http://localhost:3000'
;(process.env as Record<string, string | undefined>).NODE_ENV ??= 'test'
process.env.SKIP_ENV_VALIDATION ??= '1'
process.env.SUPPRESS_ENV_WARNINGS ??= '1'

import { vi, expect } from 'vitest'
import * as matchers from '@testing-library/jest-dom/matchers'
expect.extend(matchers)

// server-only throws when imported outside a React Server Component context.
// Mock it so lib/ files that guard themselves with this import work in tests.
vi.mock('server-only', () => ({}))
vi.mock('@cloudflare/next-on-pages', () => ({}))

// React cache → identity in tests (no per-request memoisation needed)
vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>()
  return { ...actual, cache: <T>(fn: T) => fn }
})

// Next.js stubs -------------------------------------------------------
vi.mock('next/navigation', () => ({
  useRouter: vi.fn(() => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  })),
  usePathname: vi.fn(() => '/'),
  useSearchParams: vi.fn(() => new URLSearchParams()),
  redirect: vi.fn(),
  notFound: vi.fn(),
}))

vi.mock('next/headers', () => ({
  cookies: vi.fn(() => ({
    get: vi.fn(),
    set: vi.fn(),
    delete: vi.fn(),
    getAll: vi.fn(() => []),
  })),
  headers: vi.fn(() => new Headers()),
}))

vi.mock('next/cache', () => ({
  revalidateTag: vi.fn(),
  revalidatePath: vi.fn(),
  unstable_cache: vi.fn((fn: unknown) => fn),
}))

// Mock matchMedia for components querying prefers-reduced-motion
if (typeof window !== 'undefined') {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })
}

import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'

afterEach(() => {
  vi.clearAllMocks()
  cleanup()
})
