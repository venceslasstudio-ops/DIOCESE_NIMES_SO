/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { describe, it, expect, vi } from 'vitest'
import type { SanitizedCollectionConfig, RequestContext, PayloadRequest } from 'payload'

// ── Access Control ─────────────────────────────────────────────────────────────

import {
  groupeCreate,
  groupeDelete,
  groupeRead,
  groupeUpdate,
} from '../../../lib/payload/access-groupes'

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
  return { req: makeReq(user), id: undefined } as Parameters<typeof groupeRead>[0]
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

describe('groupeRead (access control)', () => {
  it('public non authentifié → filtre statut=published + actif=true', () => {
    expect(groupeRead(makeAccess(null))).toEqual({
      and: [{ statut: { equals: 'published' } }, { actif: { equals: true } }],
    })
  })

  it('utilisateur de base → filtre published + actif', () => {
    expect(groupeRead(makeAccess(utilisateur))).toEqual({
      and: [{ statut: { equals: 'published' } }, { actif: { equals: true } }],
    })
  })

  it('super-admin → accès total (true)', () => {
    expect(groupeRead(makeAccess(superAdmin))).toBe(true)
  })

  it('pretre → accès total (true)', () => {
    expect(groupeRead(makeAccess(pretre))).toBe(true)
  })

  it('moderateur → accès total (true)', () => {
    expect(groupeRead(makeAccess(moderateur))).toBe(true)
  })

  it('contributeur → accès total (true)', () => {
    expect(groupeRead(makeAccess(contributeur))).toBe(true)
  })
})

describe('groupeCreate (access control)', () => {
  it('non authentifié → false', () => {
    expect(groupeCreate(makeAccess(null))).toBe(false)
  })

  it('utilisateur simple → false', () => {
    expect(groupeCreate(makeAccess(utilisateur))).toBe(false)
  })

  it('utilisateur-verifie → false', () => {
    expect(groupeCreate(makeAccess(utilisateurVerifie))).toBe(false)
  })

  it('contributeur → false', () => {
    expect(groupeCreate(makeAccess(contributeur))).toBe(false)
  })

  it('moderateur → false', () => {
    expect(groupeCreate(makeAccess(moderateur))).toBe(false)
  })

  it('pretre → true', () => {
    expect(groupeCreate(makeAccess(pretre))).toBe(true)
  })

  it('super-admin → true', () => {
    expect(groupeCreate(makeAccess(superAdmin))).toBe(true)
  })
})

describe('groupeUpdate (access control)', () => {
  it('non authentifié → false', () => {
    expect(groupeUpdate(makeAccess(null))).toBe(false)
  })

  it('super-admin → true', () => {
    expect(groupeUpdate(makeAccess(superAdmin))).toBe(true)
  })

  it('pretre → true', () => {
    expect(groupeUpdate(makeAccess(pretre))).toBe(true)
  })

  it('moderateur → false', () => {
    expect(groupeUpdate(makeAccess(moderateur))).toBe(false)
  })

  it('contributeur → where clause avec paroisse assignée', () => {
    expect(groupeUpdate(makeAccess(contributeur))).toEqual({
      'paroisse.slug': { in: ['bethleem'] },
    })
  })

  it('utilisateur-verifie → false', () => {
    expect(groupeUpdate(makeAccess(utilisateurVerifie))).toBe(false)
  })
})

describe('groupeDelete (access control)', () => {
  it('non authentifié → false', () => {
    expect(groupeDelete(makeAccess(null))).toBe(false)
  })

  it('super-admin → true', () => {
    expect(groupeDelete(makeAccess(superAdmin))).toBe(true)
  })

  it('pretre → false', () => {
    expect(groupeDelete(makeAccess(pretre))).toBe(false)
  })

  it('moderateur → false', () => {
    expect(groupeDelete(makeAccess(moderateur))).toBe(false)
  })

  it('contributeur → false', () => {
    expect(groupeDelete(makeAccess(contributeur))).toBe(false)
  })
})

// ── Hook Helpers ───────────────────────────────────────────────────────────────

import { autoSlugGroupe } from '../../../hooks/autoSlugGroupe'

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

// ── autoSlugGroupe ─────────────────────────────────────────────────────────────

describe('autoSlugGroupe hook', () => {
  it('génère un slug depuis le nom', async () => {
    const payloadMock = { find: vi.fn().mockResolvedValue({ totalDocs: 0 }) }
    const result = await autoSlugGroupe(
      hookArgs(
        { nom: 'Chorale de Noël' },
        pretre,
        'create',
        payloadMock as unknown as Record<string, unknown>,
      ),
    )
    expect((result as Record<string, unknown>).slug).toBe('chorale-de-noel')
  })

  it('ajoute un suffixe si slug déjà pris', async () => {
    const payloadMock = {
      find: vi.fn().mockResolvedValueOnce({ totalDocs: 1 }).mockResolvedValueOnce({ totalDocs: 0 }),
    }
    const result = await autoSlugGroupe(
      hookArgs(
        { nom: 'Chorale de Noël' },
        pretre,
        'create',
        payloadMock as unknown as Record<string, unknown>,
      ),
    )
    expect((result as Record<string, unknown>).slug).toBe('chorale-de-noel-2')
  })

  it("ne régénère pas le slug à l'update si slug déjà présent", async () => {
    const result = await autoSlugGroupe(
      hookArgs({ nom: 'Nouveau nom', slug: 'ancien-slug' }, pretre, 'update'),
    )
    expect((result as Record<string, unknown>).slug).toBe('ancien-slug')
  })
})

// ── Validation téléphone ─────────────────────────────────────────────────────

describe('validation téléphone (Groupe.responsable.telephone)', () => {
  const PHONE_REGEX = /^\+?[\d\s\-\.]{8,15}$/

  it('accepte un numéro E.164 valide', () => {
    expect(PHONE_REGEX.test('+33612345678')).toBe(true)
  })

  it('accepte un numéro avec espaces', () => {
    expect(PHONE_REGEX.test('+33 6 12 34 56')).toBe(true)
  })

  it('accepte un numéro avec tirets', () => {
    expect(PHONE_REGEX.test('+33-6-12-34-56')).toBe(true)
  })

  it('refuse un texte invalide', () => {
    expect(PHONE_REGEX.test('not-a-phone')).toBe(false)
  })

  it('refuse un numéro trop court', () => {
    expect(PHONE_REGEX.test('+123')).toBe(false)
  })

  it('refuse un numéro trop long', () => {
    expect(PHONE_REGEX.test('+336123456789012345678901')).toBe(false)
  })

  it('refuse des caractères spéciaux', () => {
    expect(PHONE_REGEX.test('06/12/34/56/78')).toBe(false)
  })
})
