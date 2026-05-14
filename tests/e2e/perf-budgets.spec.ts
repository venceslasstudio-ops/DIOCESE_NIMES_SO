import { test, expect } from '@playwright/test'
// lint-clock: no freezeAt needed (perf budgets are not time-dependent)

const URLs = ['/', '/prier', '/communaute/calendrier', '/communaute/annonces', '/dons']

// CI tolerance multiplier
const CI_MULTIPLIER = process.env.CI ? 1.4 : 1

const THRESHOLDS = {
  lcp: 2500 * CI_MULTIPLIER,
  cls: 0.1,
  fcp: 1800 * CI_MULTIPLIER,
}

for (const path of URLs) {
  test(`@perf Performance budget for ${path}`, async ({ page }) => {
    // Inject web-vitals lib for measurement
    await page.goto(path, { waitUntil: 'networkidle' })

    // Synthetic interaction to trigger potential INP measurement
    await page.locator('body').click({ force: true })

    // Measure LCP via PerformanceObserver
    const lcp = await page.evaluate(() => {
      return new Promise<number>((resolve) => {
        let value = 0
        const observer = new PerformanceObserver((list) => {
          const entries = list.getEntries()
          const last = entries[entries.length - 1]
          if (last) {
            value = last.startTime
          }
        })
        observer.observe({ entryTypes: ['largest-contentful-paint'] })
        setTimeout(() => {
          observer.disconnect()
          resolve(value)
        }, 3000)
      })
    })

    // Measure CLS
    const cls = await page.evaluate(() => {
      return new Promise<number>((resolve) => {
        let value = 0
        const observer = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if ('hadRecentInput' in entry && !(entry as any).hadRecentInput) {
              value += (entry as any).value ?? 0
            }
          }
        })
        observer.observe({ entryTypes: ['layout-shift'] })
        setTimeout(() => {
          observer.disconnect()
          resolve(value)
        }, 3000)
      })
    })

    // Measure FCP
    const fcp = await page.evaluate(() => {
      return new Promise<number>((resolve) => {
        const observer = new PerformanceObserver((list) => {
          const entries = list.getEntries()
          const first = entries[0]
          if (first) {
            resolve(first.startTime)
          }
        })
        observer.observe({ entryTypes: ['paint'] })
        setTimeout(() => {
          observer.disconnect()
          resolve(0)
        }, 3000)
      })
    })

    // Soft assertions — perf varies in CI
    expect(lcp, `LCP should be < ${THRESHOLDS.lcp}ms for ${path}`).toBeLessThan(THRESHOLDS.lcp)
    expect(cls, `CLS should be < ${THRESHOLDS.cls} for ${path}`).toBeLessThan(THRESHOLDS.cls)
    expect(fcp, `FCP should be < ${THRESHOLDS.fcp}ms for ${path}`).toBeLessThan(THRESHOLDS.fcp)
  })
}
