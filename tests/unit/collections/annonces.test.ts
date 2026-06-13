import { describe, it, expect, vi } from 'vitest'
import type { SanitizedCollectionConfig, RequestContext, PayloadRequest } from 'payload'

// ── Access Control ─────────────────────────────────────────────────────────────

import {
  annonceCreate,
  annonceDelete,
  annonceRead,
  annonceUpdate,
} from '../../../lib/payload/access-annonces'

interface MockUser {
  id: number | string
  role: string
  paroissesContrib?: { id: number | string; slug?: string }[]
}

const mockCollection = {} as SanitizedCollectionConfig
const mockContext = {} as RequestContext

function makeReq(user: MockUser | null = null): PayloadRequest {
  return { user } as unknown as PayloadRequest
}

function makeAccess(user: MockUser | null) {
  return { req: makeReq(user), id: undefined } as Parameters<typeof annonceRead>[0]
}

const superAdmin: MockUser = { id: 1, role: 'super-admin' }
const pretre: MockUser = { id: 2, role: 'pretre' }
const moderateur: MockUser = { id: 3, role: 'moderateur' }
const contributeur: MockUser = {
  id: 4,
  role: 'contributeur',
  paroissesContrib: [{ id: 10, slug: 'bethleem' }],
}
const utilisateurVerifie: MockUser = { id: 5, role: 'utilisateur-verifie' }
const utilisateur: MockUser = { id: 6, role: 'utilisateur' }

describe('annonceRead (access control)', () => {
  it('public non authentifié → filtre statut=published', () => {
    expect(annonceRead(makeAccess(null))).toEqual({ statut: { equals: 'published' } })
  })

  it('utilisateur de base → filtre published + ses annonces', () => {
    const result = annonceRead(makeAccess(utilisateur))
    expect(result).toEqual({
      or: [{ statut: { equals: 'published' } }, { auteur: { equals: 6 } }],
    })
  })

  it('utilisateur-verifie → filtre published + ses annonces', () => {
    const result = annonceRead(makeAccess(utilisateurVerifie))
    expect(result).toMatchObject({ or: expect.any(Array) })
  })

  it('super-admin → accès total (true)', () => {
    expect(annonceRead(makeAccess(superAdmin))).toBe(true)
  })

  it('pretre → accès total (true)', () => {
    expect(annonceRead(makeAccess(pretre))).toBe(true)
  })

  it('moderateur → accès total (true)', () => {
    expect(annonceRead(makeAccess(moderateur))).toBe(true)
  })
})

describe('annonceCreate (access control)', () => {
  it('non authentifié → false', () => {
    expect(annonceCreate(makeAccess(null))).toBe(false)
  })

  it('utilisateur simple → false', () => {
    expect(annonceCreate(makeAccess(utilisateur))).toBe(false)
  })

  it('utilisateur-verifie → true', () => {
    expect(annonceCreate(makeAccess(utilisateurVerifie))).toBe(true)
  })

  it('contributeur → true', () => {
    expect(annonceCreate(makeAccess(contributeur))).toBe(true)
  })

  it('moderateur → false (ne peut pas créer)', () => {
    expect(annonceCreate(makeAccess(moderateur))).toBe(false)
  })

  it('pretre → true', () => {
    expect(annonceCreate(makeAccess(pretre))).toBe(true)
  })

  it('super-admin → true', () => {
    expect(annonceCreate(makeAccess(superAdmin))).toBe(true)
  })
})

describe('annonceUpdate (access control)', () => {
  it('non authentifié → false', () => {
    expect(annonceUpdate(makeAccess(null))).toBe(false)
  })

  it('super-admin → true', () => {
    expect(annonceUpdate(makeAccess(superAdmin))).toBe(true)
  })

  it('pretre → true', () => {
    expect(annonceUpdate(makeAccess(pretre))).toBe(true)
  })

  it('moderateur → true', () => {
    expect(annonceUpdate(makeAccess(moderateur))).toBe(true)
  })

  it('utilisateur-verifie → where clause avec contrainte auteur + statut + 24h', () => {
    const result = annonceUpdate(makeAccess(utilisateurVerifie))
    expect(result).toMatchObject({
      and: [
        { auteur: { equals: 5 } },
        // `published` inclus (K2) : l'auteur peut rouvrir son annonce publiée
        // en relecture (published → review via validateStatutTransition).
        { statut: { in: ['draft', 'review', 'published'] } },
        { createdAt: { greater_than: expect.any(String) } },
      ],
    })
  })
})

describe('annonceDelete (access control)', () => {
  it('non authentifié → false', () => {
    expect(annonceDelete(makeAccess(null))).toBe(false)
  })

  it('super-admin → true', () => {
    expect(annonceDelete(makeAccess(superAdmin))).toBe(true)
  })

  it('pretre → true', () => {
    expect(annonceDelete(makeAccess(pretre))).toBe(true)
  })

  it('moderateur → true', () => {
    expect(annonceDelete(makeAccess(moderateur))).toBe(true)
  })

  it('utilisateur-verifie → where clause statut=draft uniquement', () => {
    expect(annonceDelete(makeAccess(utilisateurVerifie))).toEqual({
      and: [{ auteur: { equals: 5 } }, { statut: { equals: 'draft' } }],
    })
  })
})

// ── Hook Helpers ───────────────────────────────────────────────────────────────

import { assignAuteur } from '../../../hooks/assignAuteur'
import { validateParoisseContrib } from '../../../hooks/validateParoisseContrib'
import { autoExtrait } from '../../../hooks/autoExtrait'
import { autoSlug } from '../../../hooks/autoSlug'
import { sanitizeTitre } from '../../../hooks/sanitizeTitre'
import { filterDateExpiration } from '../../../hooks/filterDateExpiration'

interface HookArgs<D extends Record<string, unknown>> {
  data: D
  req: PayloadRequest
  operation: 'create' | 'update'
  collection: SanitizedCollectionConfig
  context: RequestContext
  originalDoc?: unknown
}

function makeHookReq(
  user: MockUser | null = null,
  payloadMock?: Record<string, unknown>,
): PayloadRequest {
  return { user, payload: payloadMock ?? {} } as unknown as PayloadRequest
}

function hookArgs<D extends Record<string, unknown>>(
  data: D,
  user: MockUser | null,
  operation: 'create' | 'update' = 'create',
  payloadMock?: Record<string, unknown>,
): HookArgs<D> {
  return {
    data,
    req: makeHookReq(user, payloadMock),
    operation,
    collection: mockCollection,
    context: mockContext,
  }
}

// ── assignAuteur ───────────────────────────────────────────────────────────────

describe('assignAuteur hook', () => {
  it('assigne auteur = user.id si absent à la création', () => {
    const result = assignAuteur(hookArgs({ titre: 'Test' }, { id: 42, role: 'contributeur' }))
    expect((result as Record<string, unknown>).auteur).toBe(42)
  })

  it('ne réassigne pas si auteur déjà présent', () => {
    const result = assignAuteur(
      hookArgs({ titre: 'Test', auteur: 99 }, { id: 42, role: 'contributeur' }),
    )
    expect((result as Record<string, unknown>).auteur).toBe(99)
  })

  it("ne s'applique pas à update", () => {
    const result = assignAuteur(hookArgs({ titre: 'Update' }, pretre, 'update'))
    expect((result as Record<string, unknown>).auteur).toBeUndefined()
  })

  it('lève une erreur si req.user absent', () => {
    expect(() => assignAuteur(hookArgs({}, null))).toThrow()
  })
})

// ── validateParoisseContrib ────────────────────────────────────────────────────

describe('validateParoisseContrib hook', () => {
  it('laisse passer un super-admin sans vérification de paroisse', () => {
    const data = { paroisse: 999 }
    expect(validateParoisseContrib(hookArgs(data, superAdmin))).toEqual(data)
  })

  it('rejette un contributeur sur une paroisse non assignée', () => {
    expect(() => validateParoisseContrib(hookArgs({ paroisse: 999 }, contributeur))).toThrow()
  })

  it('accepte un contributeur sur une paroisse assignée', () => {
    const data = { paroisse: 10 }
    expect(validateParoisseContrib(hookArgs(data, contributeur))).toEqual(data)
  })
})

// ── autoExtrait ────────────────────────────────────────────────────────────────

describe('autoExtrait hook', () => {
  it('génère un extrait depuis le contenu Lexical', async () => {
    const contenu = {
      root: {
        type: 'root',
        children: [
          { type: 'paragraph', children: [{ type: 'text', text: 'Venez à la messe dominicale.' }] },
        ],
      },
    }
    const result = await autoExtrait(hookArgs({ contenu }, pretre))
    expect((result as Record<string, unknown>).extrait).toBe('Venez à la messe dominicale.')
  })

  it("tronque l'extrait à 300 caractères", async () => {
    const longText = 'mot '.repeat(100)
    const contenu = {
      root: {
        type: 'root',
        children: [{ type: 'paragraph', children: [{ type: 'text', text: longText.trim() }] }],
      },
    }
    const result = await autoExtrait(hookArgs({ contenu }, pretre))
    const extrait = (result as Record<string, unknown>).extrait as string
    expect(extrait.length).toBeLessThanOrEqual(305)
  })

  it('ne modifie pas data si contenu absent', async () => {
    const data = { titre: 'Annonce sans contenu' }
    expect(await autoExtrait(hookArgs(data, pretre))).toEqual(data)
  })
})

// ── sanitizeTitre ──────────────────────────────────────────────────────────────

describe('sanitizeTitre hook', () => {
  it('strip les balises HTML du titre', () => {
    const result = sanitizeTitre(hookArgs({ titre: '<b>Messe</b> de Noël' }, pretre))
    expect((result as Record<string, unknown>).titre).toBe('Messe de Noël')
  })

  it('normalise NFC', () => {
    const result = sanitizeTitre(hookArgs({ titre: 'église' }, pretre))
    expect((result as Record<string, unknown>).titre).toBe('église')
  })

  it('supprime les caractères de contrôle', () => {
    const result = sanitizeTitre(hookArgs({ titre: 'Messe\x00de\x1fPâques' }, pretre))
    expect((result as Record<string, unknown>).titre).toBe('MessedePâques')
  })

  it('lève une erreur si titre vide après nettoyage', () => {
    expect(() => sanitizeTitre(hookArgs({ titre: '<script></script>' }, pretre))).toThrow()
  })
})

// ── autoSlug ───────────────────────────────────────────────────────────────────

describe('autoSlug hook', () => {
  it('génère un slug depuis le titre', async () => {
    const payloadMock = { find: vi.fn().mockResolvedValue({ totalDocs: 0 }) }
    const result = await autoSlug(
      hookArgs(
        { titre: 'Messe de Noël en famille' },
        pretre,
        'create',
        payloadMock as unknown as Record<string, unknown>,
      ),
    )
    expect((result as Record<string, unknown>).slug).toBe('messe-de-noel-en-famille')
  })

  it('ajoute un suffixe si slug déjà pris', async () => {
    const payloadMock = {
      find: vi.fn().mockResolvedValueOnce({ totalDocs: 1 }).mockResolvedValueOnce({ totalDocs: 0 }),
    }
    const result = await autoSlug(
      hookArgs(
        { titre: 'Messe dimanche' },
        pretre,
        'create',
        payloadMock as unknown as Record<string, unknown>,
      ),
    )
    expect((result as Record<string, unknown>).slug).toBe('messe-dimanche-2')
  })

  it("ne régénère pas le slug à l'update si slug déjà présent", async () => {
    const result = await autoSlug(
      hookArgs({ titre: 'Nouveau titre', slug: 'ancien-slug' }, pretre, 'update'),
    )
    expect((result as Record<string, unknown>).slug).toBe('ancien-slug')
  })
})

// ── filterDateExpiration ───────────────────────────────────────────────────────

describe('filterDateExpiration hook (beforeOperation)', () => {
  function makeOpArgs(operation: string, user: MockUser | null, where?: unknown) {
    return {
      args: { where, limit: 10, depth: 0 },
      operation,
      req: { user } as unknown as PayloadRequest,
      collection: mockCollection,
      context: mockContext,
    }
  }

  it('ajoute le filtre dateExpiration pour les utilisateurs non connectés', () => {
    const result = filterDateExpiration(makeOpArgs('find', null))
    expect(result).toMatchObject({
      where: { and: expect.arrayContaining([expect.objectContaining({ or: expect.any(Array) })]) },
    })
  })

  it('ne filtre pas pour un utilisateur connecté', () => {
    const result = filterDateExpiration(makeOpArgs('find', pretre))
    expect(result).not.toHaveProperty('where.and')
  })

  it("ne s'applique pas aux opérations non-find", () => {
    const result = filterDateExpiration(makeOpArgs('create', null))
    expect(result).toEqual({ where: undefined, limit: 10, depth: 0 })
  })
})

// ── Validation URL lienExterne ─────────────────────────────────────────────────

describe('validation URL lienExterne', () => {
  const URL_REGEX = /^https:\/\/[^\s<>"']+$/

  it('accepte une URL https valide', () => {
    expect(URL_REGEX.test('https://example.com/page')).toBe(true)
  })

  it('refuse une URL http', () => {
    expect(URL_REGEX.test('http://example.com')).toBe(false)
  })

  it('refuse javascript:', () => {
    expect(URL_REGEX.test('javascript:alert(1)')).toBe(false)
  })

  it('refuse data:', () => {
    expect(URL_REGEX.test('data:text/html,<h1>XSS</h1>')).toBe(false)
  })

  it('refuse les URLs avec espaces', () => {
    expect(URL_REGEX.test('https://example.com/page avec espaces')).toBe(false)
  })

  it('refuse les URLs avec guillemets', () => {
    expect(URL_REGEX.test('https://example.com/"injection"')).toBe(false)
  })
})
