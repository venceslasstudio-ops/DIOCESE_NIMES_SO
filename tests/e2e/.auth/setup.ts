import { test as setup, expect } from '@playwright/test'
import path from 'node:path'

const ROLES = [
  { name: 'utilisateur', email: 'user@test.local', role: 'utilisateur' },
  { name: 'utilisateur-verifie', email: 'verifie@test.local', role: 'utilisateur-verifie' },
  { name: 'contributeur', email: 'contrib@test.local', role: 'contributeur' },
  { name: 'pretre', email: 'pretre@test.local', role: 'pretre' },
  { name: 'moderateur', email: 'modo@test.local', role: 'moderateur' },
  { name: 'super-admin', email: 'admin@test.local', role: 'super-admin' },
] as const

for (const r of ROLES) {
  setup(`auth: ${r.name}`, async ({ page, context }) => {
    await page.route('**/auth/v1/otp', async (route) => {
      await route.fulfill({
        status: 200,
        body: JSON.stringify({ data: { user: null, session: null }, error: null }),
      })
    })
    await page.route('**/auth/v1/verify', async (route) => {
      await route.fulfill({
        status: 200,
        body: JSON.stringify({
          access_token: `fake.${r.role}.jwt`,
          refresh_token: `fake.${r.role}.refresh`,
          expires_in: 3600,
          token_type: 'bearer',
          user: {
            id: `test-${r.name}`,
            email: r.email,
            app_metadata: { role: r.role },
          },
        }),
      })
    })
    await page.goto('/connexion')
    await page.getByLabel('Email').fill(r.email)
    await page.getByRole('button', { name: /lien magique/i }).click()
    await page.goto(`/auth/callback?token_hash=fake-${r.role}&type=email`)
    await expect(page).toHaveURL(/\/(accueil|onboarding|$)/)
    await context.storageState({
      path: path.resolve(`tests/e2e/.auth/${r.name}.json`),
    })
  })
}
