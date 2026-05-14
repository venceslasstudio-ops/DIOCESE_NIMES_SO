import type { Page, CDPSession } from '@playwright/test'

/**
 * Apply CPU throttling and Slow 3G network emulation via Chrome DevTools Protocol.
 * Use in beforeEach for specs that need low-end device simulation.
 */
export async function emulateLowEnd(page: Page): Promise<void> {
  const client = await page.context().newCDPSession(page)
  await client.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  await client.send('Network.emulateNetworkConditions', {
    offline: false,
    downloadThroughput: (500 * 1024) / 8,
    uploadThroughput: (500 * 1024) / 8,
    latency: 400,
  })
}

/**
 * Restore normal CPU and network conditions.
 */
export async function restoreNetwork(page: Page): Promise<void> {
  const client = await page.context().newCDPSession(page)
  await client.send('Emulation.setCPUThrottlingRate', { rate: 1 })
  await client.send('Network.emulateNetworkConditions', {
    offline: false,
    downloadThroughput: -1,
    uploadThroughput: -1,
    latency: 0,
  })
}
