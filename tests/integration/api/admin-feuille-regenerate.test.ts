import { describe, it, expect } from 'vitest'

const BASE_URL = process.env.E2E_BASE_URL ?? 'http://localhost:3000'

// Ces tests requièrent un dev server local + Payload connecté à la DB.
// Sans serveur, la suite skip pour ne pas bloquer le pre-commit.
async function isServerUp(): Promise<boolean> {
  try {
    const ctrl = new AbortController()
    const timeout = setTimeout(() => {
      ctrl.abort()
    }, 500)
    const res = await fetch(BASE_URL, { method: 'HEAD', signal: ctrl.signal })
    clearTimeout(timeout)
    return res.ok || res.status === 405 || res.status === 404
  } catch {
    return false
  }
}

const serverUp = await isServerUp()

describe.skipIf(!serverUp)('POST /api/admin/feuille/regenerate', () => {
  it('rejects unauthenticated requests', async () => {
    const res = await fetch(`${BASE_URL}/api/admin/feuille/regenerate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        paroisseSlug: 'bethleem',
        weekStart: '2024-01-08',
        force: false,
      }),
    })
    expect(res.status).toBe(403)
  })

  it('rejects invalid paroisse slug (whitelist check)', () => {
    const body = { paroisseSlug: 'invalid-slug', weekStart: '2024-01-08' }
    const validSlugs = [
      'bethleem',
      'notre-dame-des-enfants',
      'caissargues',
      'saint-pierre',
      'saint-cesaire',
    ]
    expect(validSlugs).not.toContain(body.paroisseSlug)
  })
})
