/**
 * Minimal E2E seed: 1 paroisse per test + 1 user per role.
 * Relies on the dev seed endpoint; no-op if unavailable.
 */
export const E2E_SEED_PAROISSES = [{ slug: 'bethleem', nom: 'Bethléem' }]

export const E2E_SEED_USERS = [
  { email: 'e2e-admin@test.local', role: 'super-admin' },
  { email: 'e2e-pretre@test.local', role: 'pretre' },
  { email: 'e2e-contrib@test.local', role: 'contributeur' },
  { email: 'e2e-mod@test.local', role: 'moderateur' },
  { email: 'e2e-verifie@test.local', role: 'utilisateur-verifie' },
  { email: 'e2e-user@test.local', role: 'utilisateur' },
]

export async function seedE2E(baseURL: string): Promise<void> {
  try {
    const res = await fetch(`${baseURL}/api/dev/seed-e2e`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paroisses: E2E_SEED_PAROISSES, users: E2E_SEED_USERS }),
    })
    if (!res.ok && res.status !== 404) {
      const status = String(res.status)
      console.warn(`[seed fixture] seed-e2e returned ${status}`)
    }
  } catch {
    // Endpoint not available — skip seed silently
  }
}
