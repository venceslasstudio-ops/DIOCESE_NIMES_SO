import type { Page } from '@playwright/test'

export async function mockSupabaseAuth(page: Page) {
  await page.route('**/auth/v1/**', async (route) => {
    await route.fulfill({ status: 200, body: '{}' })
  })
}

export async function mockSupabaseStorage(page: Page) {
  await page.route('**/storage/v1/**', async (route) => {
    await route.fulfill({
      status: 200,
      body: JSON.stringify({ signedUrl: 'https://example.com/fake-signed-url' }),
    })
  })
}

export async function mockResendEmail(page: Page) {
  await page.route('https://api.resend.com/**', async (route) => {
    await route.fulfill({ status: 200, body: JSON.stringify({ id: 'fake-resend-id' }) })
  })
}

export async function mockAelfApi(
  page: Page,
  fixturePath = 'tests/e2e/fixtures/aelf/2026-05-13.json',
) {
  await page.route('**/aelf/**', async (route) => {
    try {
      const fs = await import('node:fs')
      const data = fs.readFileSync(fixturePath, 'utf-8')
      await route.fulfill({ status: 200, body: data })
    } catch {
      await route.fulfill({
        status: 200,
        body: JSON.stringify({
          date: '2026-05-13',
          lectures: [{ type: 'lecture', texte: 'Fake AELF lecture' }],
        }),
      })
    }
  })
}

export async function mockPlausible(page: Page) {
  await page.route('**/api/event', async (route) => {
    await route.fulfill({ status: 200, body: 'ok' })
  })
  await page.route('**/*.plausible.io/**', async (route) => {
    await route.abort('blockedbyclient')
  })
}

export async function mockSentry(page: Page) {
  const captured: unknown[] = []
  await page.route('**/sentry.io/**', async (route) => {
    captured.push(route.request().postDataJSON() ?? null)
    await route.fulfill({ status: 200, body: '{}' })
  })
  return { captured }
}

export async function mockPushSubscription(page: Page) {
  await page.addInitScript(() => {
    // @ts-expect-error fake PushManager
    globalThis.PushManager = class {
      async getSubscription() {
        return null
      }
      async subscribe() {
        return {
          endpoint: 'https://fcm.googleapis.com/fake-endpoint',
          toJSON: () => ({
            endpoint: 'https://fcm.googleapis.com/fake-endpoint',
            keys: { p256dh: 'fake', auth: 'fake' },
          }),
        }
      }
    }
    if (!globalThis.navigator.serviceWorker) {
      // @ts-expect-error minimal stub
      globalThis.navigator.serviceWorker = {
        ready: Promise.resolve({
          pushManager: new globalThis.PushManager(),
        }),
      }
    }
  })
}

export async function mockMeilisearch(page: Page, hits?: unknown[]) {
  await page.route('**/indexes/**/search', async (route) => {
    await route.fulfill({
      status: 200,
      body: JSON.stringify({
        hits: hits ?? [],
        estimatedTotalHits: hits?.length ?? 0,
        query: '',
      }),
    })
  })
}
