import { describe, it, expect } from 'vitest'

const BASE_URL = process.env.E2E_BASE_URL ?? 'http://localhost:3000'

// Ces tests requièrent un dev server local (port 3000). Sans serveur,
// la suite skip pour ne pas bloquer le pre-commit. Lancer `pnpm dev`
// avant de relancer si on veut exécuter ces tests.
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

describe.skipIf(!serverUp)('POST /api/cron/feuille', () => {
  it('rejects missing auth token', async () => {
    const res = await fetch(`${BASE_URL}/api/cron/feuille`, {
      method: 'POST',
    })
    expect(res.status).toBe(401)
  })

  it('rejects invalid auth token', async () => {
    const res = await fetch(`${BASE_URL}/api/cron/feuille`, {
      method: 'POST',
      headers: { Authorization: 'Bearer invalid-token' },
    })
    expect(res.status).toBe(401)
  })
})
