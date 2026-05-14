import { test, expect } from '@playwright/test'
import { mockMeilisearch } from './fixtures/mocks'

test.describe('recherche vocale @critical', () => {
  test.beforeEach(async ({ page }) => {
    await mockMeilisearch(page, [
      { id: 'annonce-1', title: 'Annonce test', collection: 'annonces' },
      { id: 'event-1', title: 'Événement test', collection: 'evenements' },
    ])
  })

  test('bouton micro visible dans la barre de recherche', async ({ page }) => {
    await page.goto('/')
    await page.keyboard.press('Control+k')
    await expect(page.locator('[data-testid="voice-search-btn"]')).toBeVisible()
  })

  test('transcription mock affiche résultats', async ({ page }) => {
    await page.goto('/')
    await page.keyboard.press('Control+k')
    await page.locator('[data-testid="voice-search-btn"]').click()
    // Simuler transcription via injection
    await page.evaluate(() => {
      window.dispatchEvent(new CustomEvent('voiceTranscript', { detail: 'annonces' }))
    })
    await expect(page.locator('[data-testid="search-result"]').first()).toBeVisible()
  })
})
