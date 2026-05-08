/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { describe, it, expect, vi } from 'vitest'
import type { PayloadRequest } from 'payload'

// ── Access Control ─────────────────────────────────────────────────────────────

import {
  homelieCreate,
  homelieRead,
  homelieUpdateDelete,
} from '../../../lib/payload/access-homelies'

import { autoSlugHomelie } from '../../../hooks/autoSlugHomelie'

interface MockUser {
  id: number | string
  role: string
  paroissesContrib?: { id: number | string; slug?: string }[]
}

function makeReq(user: MockUser | null = null): PayloadRequest {
  return { user } as unknown as PayloadRequest
}

function makeAccess(user: MockUser | null) {
  return { req: makeReq(user), id: undefined } as Parameters<typeof homelieRead>[0]
}

describe('Homélies — RBAC Access Control', () => {
  const superAdmin = { id: 1, role: 'super-admin' }
  const pretre = { id: 2, role: 'pretre' }
  const moderateur = { id: 3, role: 'moderateur' }
  const contributeur = {
    id: 4,
    role: 'contributeur',
    paroissesContrib: [{ id: 10, slug: 'nd-des-enfants' }],
  }
  const simpleVerifie = { id: 5, role: 'utilisateur-verifie' }
  const visiteur = null

  describe('read', () => {
    it('autorise tout le monde (public)', () => {
      expect(homelieRead(makeAccess(visiteur))).toBe(true)
      expect(homelieRead(makeAccess(simpleVerifie))).toBe(true)
    })
  })

  describe('create', () => {
    it('refuse anonyme et utilisateur', () => {
      expect(homelieCreate(makeAccess(visiteur))).toBe(false)
      expect(homelieCreate(makeAccess(simpleVerifie))).toBe(false)
    })

    it('autorise super-admin, pretre et contributeur', () => {
      expect(homelieCreate(makeAccess(superAdmin))).toBe(true)
      expect(homelieCreate(makeAccess(pretre))).toBe(true)
      expect(homelieCreate(makeAccess(contributeur))).toBe(true)
    })
  })

  describe('update / delete', () => {
    it('refuse anonyme et utilisateur', () => {
      expect(homelieUpdateDelete(makeAccess(visiteur))).toBe(false)
      expect(homelieUpdateDelete(makeAccess(simpleVerifie))).toBe(false)
      expect(homelieUpdateDelete(makeAccess(moderateur))).toBe(false)
    })

    it('autorise super-admin et prêtre (full access)', () => {
      expect(homelieUpdateDelete(makeAccess(superAdmin))).toBe(true)
      expect(homelieUpdateDelete(makeAccess(pretre))).toBe(true)
    })

    it('limite le contributeur à ses paroisses', () => {
      const result = homelieUpdateDelete(makeAccess(contributeur))
      expect(result).toEqual({ paroisse: { in: ['10'] } })
    })

    it('refuse un contributeur sans paroisses assignées', () => {
      const emptyContrib = { id: 6, role: 'contributeur', paroissesContrib: [] }
      expect(homelieUpdateDelete(makeAccess(emptyContrib))).toBe(false)
    })
  })
})

describe('Homélies — autoSlugHomelie hook', () => {
  it('génère un slug à partir de la date et du titre', async () => {
    const mockPayloadFind = vi.fn().mockResolvedValue({ totalDocs: 0 })
    const req = { payload: { find: mockPayloadFind } } as unknown as PayloadRequest

    const data = {
      titre: 'Dimanche de Pâques',
      date: '2026-04-05T10:00:00.000Z',
    }

    const result = await autoSlugHomelie({
      data,
      req,
      operation: 'create',
      originalDoc: {},
    } as unknown as Parameters<typeof autoSlugHomelie>[0])

    expect((result as Record<string, unknown>).slug).toBe('2026-04-05-dimanche-de-paques')
  })

  it('génère un slug avec suffixe en cas de collision', async () => {
    const mockPayloadFind = vi
      .fn()
      // La base existe déjà
      .mockResolvedValueOnce({ totalDocs: 1 })
      // Mais avec le suffixe -2 ça passe
      .mockResolvedValueOnce({ totalDocs: 0 })

    const req = { payload: { find: mockPayloadFind } } as unknown as PayloadRequest

    const data = {
      titre: 'Homélie spéciale',
      date: '2026-05-08T10:00:00.000Z',
    }

    const result = await autoSlugHomelie({
      data,
      req,
      operation: 'create',
      originalDoc: {},
    } as unknown as Parameters<typeof autoSlugHomelie>[0])

    expect((result as Record<string, unknown>).slug).toBe('2026-05-08-homelie-speciale-2')
    expect(mockPayloadFind).toHaveBeenCalledTimes(2)
  })

  it("ne modifie pas le slug existant lors d'un update", async () => {
    const data = {
      titre: 'Titre modifié',
      date: '2026-01-01T10:00:00.000Z',
    }
    const originalDoc = {
      slug: '2026-01-01-ancien-titre',
    }
    const result = await autoSlugHomelie({
      data,
      req: {} as PayloadRequest,
      operation: 'update',
      originalDoc,
    } as unknown as Parameters<typeof autoSlugHomelie>[0])
    expect(result).toBe(data)
  })
})
