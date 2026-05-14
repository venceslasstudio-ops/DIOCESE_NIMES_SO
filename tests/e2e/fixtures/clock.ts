import type { Page } from '@playwright/test'

/**
 * Freeze Date.now and performance.now at a fixed timestamp.
 * Use for any spec touching calendar, RRULE, token expiry, intentions, push schedule, etc.
 */
export async function freezeAt(page: Page, iso: string): Promise<void> {
  const fixed = new Date(iso).getTime()
  await page.addInitScript(
    ([ts]) => {
      const RealDate = Date

      const FrozenDate = function (this: any, ...args: any[]) {
        if (args.length === 0) return new RealDate(ts)

        return new (RealDate as any)(...args)
      } as any
      FrozenDate.prototype = RealDate.prototype
      FrozenDate.now = () => ts
      FrozenDate.parse = RealDate.parse
      FrozenDate.UTC = RealDate.UTC
      globalThis.Date = FrozenDate
      const realPerfNow = performance.now.bind(performance)
      const t0 = realPerfNow()
      performance.now = () => ts - (RealDate.now() - t0)
    },
    [fixed] as const,
  )
}
