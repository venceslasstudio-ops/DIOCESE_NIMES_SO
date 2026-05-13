import { test, expect } from '@playwright/test'

test.describe('Voice Search', () => {
  test('hides mic button when Web Speech API is not supported', async ({ page }) => {
    await page.goto('/')
    await page.waitForSelector('main')

    // Remove SpeechRecognition from window to simulate unsupported browser
    await page.evaluate(() => {
      delete (window as unknown as Record<string, unknown>).SpeechRecognition
      delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition
    })

    // Refresh so the component re-evaluates capability
    await page.reload()
    await page.waitForSelector('main')

    const micBtn = page.locator(
      'button[aria-label="Recherche vocale"], button[aria-label="Arrêter la recherche vocale (écoute)"]',
    )
    await expect(micBtn).toHaveCount(0)
  })

  test('shows mic button when Web Speech API is supported', async ({ page }) => {
    await page.goto('/')
    await page.waitForSelector('main')

    await page.evaluate(() => {
      if (!('SpeechRecognition' in window)) {
        ;(window as unknown as Record<string, unknown>).SpeechRecognition =
          class MockSpeechRecognition {
            lang = ''
            continuous = false
            interimResults = false
            onresult: ((e: unknown) => void) | null = null
            onerror: ((e: unknown) => void) | null = null
            onend: (() => void) | null = null

            start() {
              // no-op
            }

            stop() {
              // no-op
            }

            abort() {
              // no-op
            }
          }
      }
    })

    await page.reload()
    await page.waitForSelector('main')

    const micBtn = page.getByRole('button', { name: /recherche vocale/i })
    await expect(micBtn).toBeVisible()
  })

  test('clicking mic shows listening banner and triggers search on final result', async ({
    page,
  }) => {
    await page.goto('/')
    await page.waitForSelector('main')

    await page.evaluate(() => {
      class MockSpeechRecognition {
        lang = ''
        continuous = false
        interimResults = false
        onresult: ((e: unknown) => void) | null = null
        onerror: ((e: unknown) => void) | null = null
        onend: (() => void) | null = null

        start() {
          // Simulate interim result after a short delay
          setTimeout(() => {
            if (this.onresult) {
              this.onresult({
                resultIndex: 0,
                results: [
                  {
                    isFinal: false,
                    length: 1,
                    0: { transcript: 'messe dimanche', confidence: 0.9 },
                  },
                ],
              })
            }
          }, 50)

          // Simulate final result
          setTimeout(() => {
            if (this.onresult) {
              this.onresult({
                resultIndex: 0,
                results: [
                  {
                    isFinal: true,
                    length: 1,
                    0: { transcript: 'messe dimanche', confidence: 0.95 },
                  },
                ],
              })
            }
            if (this.onend) {
              this.onend()
            }
          }, 150)
        }

        stop() {
          if (this.onend) {
            this.onend()
          }
        }

        abort() {
          // no-op
        }
      }

      ;(window as unknown as Record<string, unknown>).SpeechRecognition = MockSpeechRecognition
    })

    await page.reload()
    await page.waitForSelector('main')

    const micBtn = page.getByRole('button', { name: /recherche vocale/i })
    await expect(micBtn).toBeVisible()

    await micBtn.click()

    // Listening banner should appear
    const banner = page.getByText(/En écoute/)
    await expect(banner).toBeVisible()

    // Wait for final result navigation
    await page.waitForURL(/\/recherche\?q=messe%20dimanche/)
    expect(page.url()).toContain('/recherche?q=messe%20dimanche')
  })

  test('hides mic button when voice search is disabled in settings', async ({ page }) => {
    await page.goto('/')
    await page.waitForSelector('main')

    await page.evaluate(() => {
      localStorage.setItem('voiceSearchEnabled', 'false')
      if (!('SpeechRecognition' in window)) {
        ;(window as unknown as Record<string, unknown>).SpeechRecognition =
          class MockSpeechRecognition {
            lang = ''
            continuous = false
            interimResults = false
            onresult: ((e: unknown) => void) | null = null
            onerror: ((e: unknown) => void) | null = null
            onend: (() => void) | null = null
            start() {
              /* no-op */
            }
            stop() {
              /* no-op */
            }
            abort() {
              /* no-op */
            }
          }
      }
    })

    await page.reload()
    await page.waitForSelector('main')

    const micBtn = page.locator(
      'button[aria-label="Recherche vocale"], button[aria-label="Arrêter la recherche vocale (écoute)"]',
    )
    await expect(micBtn).toHaveCount(0)
  })
})
