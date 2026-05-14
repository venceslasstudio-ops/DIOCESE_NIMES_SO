# Playwright Fixtures

## Auth (`tests/e2e/fixtures/auth.ts`)

```ts
import { test } from './fixtures/auth'
test('as contributeur', async ({ page, asRole }) => {
  await asRole('contributeur')
  await page.goto('/admin')
})
```

## Clock (`tests/e2e/fixtures/clock.ts`)

```ts
import { freezeAt } from './fixtures/clock'
test.beforeEach(async ({ page }) => {
  await freezeAt(page, '2026-05-13T08:00:00Z')
})
```

## Mocks (`tests/e2e/fixtures/mocks.ts`)

```ts
import { mockSupabaseAuth, mockResendEmail } from './fixtures/mocks'
test.beforeEach(async ({ page }) => {
  await mockSupabaseAuth(page)
  await mockResendEmail(page)
})
```
