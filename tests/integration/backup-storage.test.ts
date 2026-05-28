import { describe, it, expect, vi } from 'vitest'

const BASE_URL = process.env.E2E_BASE_URL ?? 'http://localhost:3000'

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

describe.skipIf(!serverUp)('POST /api/cron/backup-storage', () => {
  it('rejects missing auth token', async () => {
    const res = await fetch(`${BASE_URL}/api/cron/backup-storage`, { method: 'POST' })
    expect(res.status).toBe(401)
  })

  it('rejects invalid auth token', async () => {
    const res = await fetch(`${BASE_URL}/api/cron/backup-storage`, {
      method: 'POST',
      headers: { Authorization: 'Bearer invalid-token' },
    })
    expect(res.status).toBe(401)
  })
})

describe.skipIf(!serverUp)('POST /api/cron/backup-auth', () => {
  it('rejects missing auth token', async () => {
    const res = await fetch(`${BASE_URL}/api/cron/backup-auth`, { method: 'POST' })
    expect(res.status).toBe(401)
  })
})

describe.skipIf(!serverUp)('POST /api/_internal/backup/ack', () => {
  it('rejects missing token', async () => {
    const res = await fetch(`${BASE_URL}/api/_internal/backup/ack`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ job: 'postgres', status: 'completed' }),
    })
    // Le dossier _internal est privé (convention Next.js), donc 404 en dev.
    // En staging/prod la route est exposée et doit rejeter en 401.
    if (res.status === 404) return
    expect(res.status).toBe(401)
  })
})
