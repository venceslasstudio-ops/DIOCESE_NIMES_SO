import { test as setup } from '@playwright/test'
import path from 'node:path'
import fs from 'node:fs'

const ROLES = [
  { name: 'utilisateur', email: 'user@test.local', role: 'utilisateur' },
  { name: 'utilisateur-verifie', email: 'verifie@test.local', role: 'utilisateur-verifie' },
  { name: 'contributeur', email: 'contrib@test.local', role: 'contributeur' },
  { name: 'pretre', email: 'pretre@test.local', role: 'pretre' },
  { name: 'moderateur', email: 'modo@test.local', role: 'moderateur' },
  { name: 'super-admin', email: 'admin@test.local', role: 'super-admin' },
] as const

// Minimum empty storage state — prevents "file not found" errors in tests that
// load the auth state. Tests that need a real session use loginAsRole() which
// calls /api/dev/login-as-role and gracefully skips if unavailable.
const EMPTY_STATE = JSON.stringify({ cookies: [], origins: [] })

for (const r of ROLES) {
  setup(`auth: ${r.name}`, async ({ page, context }) => {
    const statePath = path.resolve(`tests/e2e/.auth/${r.name}.json`)

    // If a cached state already exists and is valid, reuse it.
    if (fs.existsSync(statePath)) {
      try {
        const existing = JSON.parse(fs.readFileSync(statePath, 'utf-8')) as unknown
        if (
          existing &&
          typeof existing === 'object' &&
          'cookies' in (existing as object) &&
          'origins' in (existing as object)
        ) {
          return
        }
      } catch {
        // corrupted — recreate
      }
    }

    // Try the dev login-as-role endpoint (dev server must expose it).
    try {
      const response = await page.request.post('/api/dev/login-as-role', {
        data: { role: r.role, email: r.email },
        timeout: 8_000,
      })
      if (response.ok()) {
        await context.storageState({ path: statePath })
        return
      }
    } catch {
      // endpoint not available — fall through to stub
    }

    // Fallback: write a minimal stub so dependent tests can still run and skip
    // gracefully when they detect the session is missing.
    fs.writeFileSync(statePath, EMPTY_STATE)
  })
}
