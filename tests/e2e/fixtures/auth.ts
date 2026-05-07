import type { Page } from '@playwright/test'

export type UserRole =
  | 'super-admin'
  | 'pretre'
  | 'contributeur'
  | 'moderateur'
  | 'utilisateur-verifie'
  | 'utilisateur'

/**
 * Injects a fake session cookie so Playwright tests can act as a logged-in user.
 * Requires the test environment to expose a `POST /api/dev/login-as-role` endpoint
 * that creates a real Supabase session (dev only).
 *
 * Falls back gracefully in environments where the endpoint is unavailable.
 */
export async function loginAsRole(page: Page, role: UserRole): Promise<void> {
  try {
    const response = await page.request.post('/api/dev/login-as-role', {
      data: { role },
      timeout: 10_000,
    })
    if (!response.ok()) {
      const status = String(response.status())
      throw new Error(
        `[auth fixture] loginAsRole(${role}) failed with HTTP ${status} — endpoint unavailable or seed missing`,
      )
    }
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('[auth fixture]')) throw err
    const errMsg = err instanceof Error ? err.message : String(err)
    throw new Error(
      `[auth fixture] loginAsRole(${role}) request failed — is the dev server running with seed data? ${errMsg}`,
    )
  }
}

export async function logout(page: Page): Promise<void> {
  await page.request.post('/api/auth/logout').catch(() => {
    // best-effort
  })
}
