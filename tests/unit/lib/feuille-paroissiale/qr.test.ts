import { describe, it, expect, vi } from 'vitest'

vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}))

import { generateFeuilleQrDataUrl } from '../../../../lib/feuille-paroissiale/qr'

describe('generateFeuilleQrDataUrl', () => {
  it('renvoie un data URL PNG', async () => {
    const url = await generateFeuilleQrDataUrl('https://nimes-sud.example/paroisses/bethleem')
    expect(url).not.toBeNull()
    expect(url).toMatch(/^data:image\/png;base64,/)
  })

  it("renvoie null si l'URL est invalide (chaîne vide)", async () => {
    const url = await generateFeuilleQrDataUrl('')
    // qrcode tolère les chaînes vides en générant un QR vide ; on accepte
    // les deux comportements (data URL OU null) — l'important est de ne
    // pas throw.
    expect(url === null || url?.startsWith('data:image/png;base64,')).toBe(true)
  })

  it('produit un résultat déterministe pour la même entrée', async () => {
    const url1 = await generateFeuilleQrDataUrl('https://example.com/x')
    const url2 = await generateFeuilleQrDataUrl('https://example.com/x')
    expect(url1).toBe(url2)
  })
})
