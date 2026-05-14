import { test, expect } from '@playwright/test'

test('clickjacking : iframe bloquée par frame-ancestors', async ({ browser }) => {
  const context = await browser.newContext()
  const page = await context.newPage()
  await page.setContent(
    `<iframe src="${process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'}" width="300" height="300"></iframe>`,
  )
  // Attendre un peu pour que le navigateur tente le chargement
  await page.waitForTimeout(500)
  const iframe = page.locator('iframe')
  // L'iframe doit être vide ou en erreur (bloquée par CSP frame-ancestors)
  const content = await iframe.evaluate(
    (el: HTMLIFrameElement) => el.contentDocument?.body?.innerText ?? '',
  )
  expect(content).toBe('')
})
