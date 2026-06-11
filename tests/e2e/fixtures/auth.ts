import { test as base, expect } from '@playwright/test'
import path from 'node:path'
import type { Page, Cookie } from '@playwright/test'

export type UserRole =
  | 'super-admin'
  | 'pretre'
  | 'contributeur'
  | 'moderateur'
  | 'utilisateur-verifie'
  | 'utilisateur'

/**
 * Typed test fixture that loads a pre-generated storage state for a given role.
 * Requires the setup project (`tests/e2e/.auth/setup.ts`) to have run first.
 */
export const test = base.extend<{ asRole: (role: UserRole) => Promise<void> }>({
  asRole: [
    async ({ context }, use) => {
      await use(async (role) => {
        await context.storageState({
          path: path.resolve(`tests/e2e/.auth/${role}.json`),
        })
      })
    },
    { scope: 'test' },
  ],
})

export { expect }

/**
 * Injects a fake session cookie so Playwright tests can act as a logged-in user.
 * Requires the test environment to expose a `POST /api/dev/login-as-role` endpoint
 * that creates a real Supabase session (dev only).
 *
 * Falls back gracefully in environments where the endpoint is unavailable.
 */
function parseSetCookie(raw: string, defaultDomain: string): Cookie | null {
  const parts = raw.split(';').map((p) => p.trim())
  const first = parts.shift()
  if (!first) return null
  const eq = first.indexOf('=')
  if (eq < 0) return null
  const name = first.slice(0, eq).trim()
  const value = first.slice(eq + 1).trim()
  const cookie: Cookie = {
    name,
    value,
    domain: defaultDomain,
    path: '/',
    expires: -1,
    httpOnly: false,
    secure: false,
    sameSite: 'Lax',
  }
  for (const attr of parts) {
    const [k, ...rest] = attr.split('=')
    if (!k) continue
    const key = k.toLowerCase()
    const v = rest.join('=').trim()
    if (key === 'domain' && v) cookie.domain = v.startsWith('.') ? v : v
    else if (key === 'path' && v) cookie.path = v
    else if (key === 'expires' && v) {
      const ts = Date.parse(v)
      if (!Number.isNaN(ts)) cookie.expires = Math.floor(ts / 1000)
    } else if (key === 'max-age' && v) {
      const secs = Number(v)
      if (!Number.isNaN(secs)) cookie.expires = Math.floor(Date.now() / 1000) + secs
    } else if (key === 'httponly') cookie.httpOnly = true
    else if (key === 'secure') cookie.secure = true
    else if (key === 'samesite' && v) {
      const lower = v.toLowerCase()
      cookie.sameSite = lower === 'strict' ? 'Strict' : lower === 'none' ? 'None' : 'Lax'
    }
  }
  return cookie
}

export async function loginAsRole(page: Page, role: UserRole): Promise<void> {
  let response
  try {
    response = await page.request.post('/api/dev/login-as-role', {
      data: { role },
      timeout: 10_000,
    })
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err)
    throw new Error(
      `[auth fixture] loginAsRole(${role}) request failed — is the dev server running with seed data? ${errMsg}`,
    )
  }
  if (!response.ok()) {
    const status = response.status()
    // 404 = ENABLE_DEV_AUTH gating (route désactivée en NODE_ENV=production /
    // NEXT_PUBLIC_ENVIRONMENT=production). Contre un serveur prod (`next start`),
    // l'auth de test est impossible par design : skip propre plutôt qu'échec
    // en ~150ms qui pollue le signal des runs.
    if (status === 404) {
      base.skip(
        true,
        `[auth fixture] /api/dev/login-as-role indisponible (HTTP 404) — ` +
          `serveur en NODE_ENV=production ou ENABLE_DEV_AUTH absent ; ` +
          `tests authentifiés non exécutables sur cette cible`,
      )
    }
    throw new Error(
      `[auth fixture] loginAsRole(${role}) failed with HTTP ${String(status)} — endpoint unavailable or seed missing`,
    )
  }

  // Forcer la propagation des cookies vers le browser context. `page.request`
  // partage en théorie le storage state, mais en pratique certains cookies
  // (Secure sur http://localhost, Domain explicite) n'arrivent pas — on parse
  // Set-Cookie nous-mêmes et on les injecte via context.addCookies().
  const headers = response.headersArray()
  const setCookies = headers.filter((h) => h.name.toLowerCase() === 'set-cookie')
  if (setCookies.length > 0) {
    const currentUrl = page.url()
    let defaultDomain = 'localhost'
    if (currentUrl && currentUrl !== 'about:blank') {
      try {
        defaultDomain = new URL(currentUrl).hostname
      } catch {
        // garde localhost
      }
    }
    const parsed: Cookie[] = []
    for (const h of setCookies) {
      const c = parseSetCookie(h.value, defaultDomain)
      if (!c) continue
      // localhost: désactiver Secure pour que les cookies soient bien envoyés en http
      if (defaultDomain === 'localhost' || defaultDomain === '127.0.0.1') {
        c.secure = false
      }
      parsed.push(c)
    }
    if (parsed.length > 0) {
      await page.context().addCookies(parsed)
    }
  }
}

export async function logout(page: Page): Promise<void> {
  await page.request.post('/api/auth/logout').catch(() => {
    // best-effort
  })
}
