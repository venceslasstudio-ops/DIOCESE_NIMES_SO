/**
 * DB reset helper for E2E test suites.
 * Calls the dev-only endpoint that truncates non-seed data and re-seeds.
 * No-op in production environments (endpoint returns 404).
 */
export async function resetDbForE2E(baseURL: string): Promise<void> {
  try {
    const res = await fetch(`${baseURL}/api/dev/reset-db`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    })
    if (!res.ok && res.status !== 404) {
      const status = String(res.status)
      console.warn(`[db fixture] reset-db returned ${status}`)
    }
  } catch {
    // Endpoint not available — skip reset silently
  }
}
