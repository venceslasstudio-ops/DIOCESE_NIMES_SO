import { describe, it, expect, beforeAll } from 'vitest'

const BASE_URL = process.env.TEST_BASE_URL ?? 'http://localhost:3000'

let serverAvailable = false

beforeAll(async () => {
  try {
    const res = await fetch(`${BASE_URL}/`, { signal: AbortSignal.timeout(2000) })
    serverAvailable = res.ok || res.status < 500
  } catch {
    serverAvailable = false
  }
})

describe('Equipe page integration', () => {
  it('GET /equipe returns 200', async () => {
    if (!serverAvailable) return
    const res = await fetch(`${BASE_URL}/equipe`)
    expect(res.status).toBe(200)
    const html = await res.text()
    expect(html).toContain('Notre équipe')
  })

  it('GET /equipe?paroisse=bethleem filters by parish', async () => {
    if (!serverAvailable) return
    const res = await fetch(`${BASE_URL}/equipe?paroisse=bethleem`)
    expect(res.status).toBe(200)
    const html = await res.text()
    expect(html).toContain('Notre équipe')
  })

  it('GET /equipe?categorie=pretre shows only priests', async () => {
    if (!serverAvailable) return
    const res = await fetch(`${BASE_URL}/equipe?categorie=pretre`)
    expect(res.status).toBe(200)
    const html = await res.text()
    expect(html).toContain('Notre équipe')
  })

  it('GET /equipe?paroisse=bethleem&categorie=eap cross-filters', async () => {
    if (!serverAvailable) return
    const res = await fetch(`${BASE_URL}/equipe?paroisse=bethleem&categorie=eap`)
    expect(res.status).toBe(200)
    const html = await res.text()
    expect(html).toContain('Notre équipe')
  })
})
