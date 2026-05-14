import { test as base, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

export const test = base.extend({})
export { expect }

export async function checkA11y(
  page: Page,
  opts?: { include?: string; exclude?: string[]; reportName?: string },
) {
  const builder = new AxeBuilder({ page }).withTags([
    'wcag2a',
    'wcag2aa',
    'wcag2aaa',
    'wcag22a',
    'wcag22aa',
    'best-practice',
  ])

  if (opts?.include) builder.include(opts.include)
  if (opts?.exclude) {
    for (const sel of opts.exclude) builder.exclude(sel)
  }

  const { violations } = await builder.analyze()
  const blocking = violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))

  // In CI, save detailed report
  if (process.env.CI && opts?.reportName) {
    const fs = await import('fs')
    const path = await import('path')
    const reportDir = path.join(process.cwd(), 'playwright-report', 'a11y')
    if (!fs.existsSync(reportDir)) fs.mkdirSync(reportDir, { recursive: true })
    fs.writeFileSync(
      path.join(reportDir, `${opts.reportName}.json`),
      JSON.stringify({ violations, timestamp: new Date().toISOString() }, null, 2),
    )
  }

  expect(blocking, JSON.stringify(blocking, null, 2)).toEqual([])
  return violations
}
