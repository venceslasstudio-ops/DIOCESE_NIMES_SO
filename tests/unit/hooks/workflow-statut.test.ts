/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unnecessary-type-assertion, @typescript-eslint/no-unsafe-return */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { PayloadRequest, RequestContext, SanitizedCollectionConfig } from 'payload'

// ── Mock logTransition (audit) ─────────────────────────────────────────────────
vi.mock('@/lib/audit/log-transition', () => ({
  logTransition: vi.fn().mockResolvedValue(undefined),
}))

import { logTransition } from '@/lib/audit/log-transition'
import {
  validateStatutTransition,
  rateMap,
  RATE_LIMIT,
} from '../../../hooks/validateStatutTransition'

type Statut = 'draft' | 'review' | 'published' | 'archived'
type Role = 'contributeur' | 'moderateur' | 'pretre' | 'super-admin' | 'utilisateur-verifie'

interface MockUser {
  id: number
  role: Role
}

const mockCollection = {} as SanitizedCollectionConfig
const mockContext = {} as RequestContext

function makeReq(user: MockUser | null): PayloadRequest {
  return { user } as unknown as PayloadRequest
}

function makeArgs({
  user,
  previousStatut,
  nextStatut,
  operation = 'update',
  originalDoc,
  extraData,
}: {
  user: MockUser | null
  previousStatut?: Statut
  nextStatut?: Statut
  operation?: 'create' | 'update'
  originalDoc?: Record<string, unknown>
  extraData?: Record<string, unknown>
}) {
  const doc = originalDoc ?? {
    id: 1,
    titre: 'Messe de Noël',
    contenu: { root: {} },
    paroisse: 10,
    categorie: 'annonce',
    statut: previousStatut ?? 'draft',
    publishedAt: null,
  }
  return {
    data: { statut: nextStatut, ...extraData },
    req: makeReq(user),
    operation,
    originalDoc: operation === 'update' ? doc : undefined,
    collection: mockCollection,
    context: mockContext,
  }
}

// Rôles de test
const superAdmin: MockUser = { id: 1, role: 'super-admin' }
const pretre: MockUser = { id: 2, role: 'pretre' }
const moderateur: MockUser = { id: 3, role: 'moderateur' }
const contributeur: MockUser = { id: 4, role: 'contributeur' }
const verifiedUser: MockUser = { id: 5, role: 'utilisateur-verifie' }

// ──────────────────────────────────────────────────────────────────────────────
// Création : force draft
// ──────────────────────────────────────────────────────────────────────────────

describe('validateStatutTransition — création', () => {
  it('force statut=draft pour un contributeur', () => {
    const result = validateStatutTransition(
      makeArgs({ user: contributeur, operation: 'create', nextStatut: 'review' }) as any,
    )
    expect((result as Record<string, unknown>).statut).toBe('draft')
  })

  it('force statut=draft pour un utilisateur vérifié', () => {
    const result = validateStatutTransition(
      makeArgs({ user: verifiedUser, operation: 'create', nextStatut: 'published' }) as any,
    )
    expect((result as Record<string, unknown>).statut).toBe('draft')
  })

  it("laisse un prêtre publier directement à la création", () => {
    const result = validateStatutTransition(
      makeArgs({ user: pretre, operation: 'create', nextStatut: 'published' }) as any,
    )
    expect((result as Record<string, unknown>).statut).toBe('published')
  })

  it('auto-set publishedAt quand prêtre publie directement', () => {
    const result = validateStatutTransition(
      makeArgs({ user: pretre, operation: 'create', nextStatut: 'published' }) as any,
    )
    expect((result as Record<string, unknown>).publishedAt).toBeTruthy()
  })

  it('laisse un super-admin définir le statut librement à la création', () => {
    const result = validateStatutTransition(
      makeArgs({ user: superAdmin, operation: 'create', nextStatut: 'review' }) as any,
    )
    expect((result as Record<string, unknown>).statut).toBe('review')
  })
})

// ──────────────────────────────────────────────────────────────────────────────
// Matrice de transitions (update)
// Chaque ligne : [role, previousStatut, nextStatut, shouldSucceed]
// ──────────────────────────────────────────────────────────────────────────────

type TransitionCase = [Role, Statut, Statut, boolean]

const TRANSITION_MATRIX: TransitionCase[] = [
  // ── contributeur ──
  ['contributeur', 'draft', 'review', true],
  ['contributeur', 'review', 'draft', true],
  ['contributeur', 'draft', 'published', false],
  ['contributeur', 'draft', 'archived', false],
  ['contributeur', 'review', 'published', false],
  ['contributeur', 'review', 'archived', false],
  ['contributeur', 'published', 'archived', false],
  ['contributeur', 'archived', 'draft', false],

  // ── moderateur ──
  ['moderateur', 'review', 'published', true],
  ['moderateur', 'review', 'draft', true],
  ['moderateur', 'published', 'archived', true],
  ['moderateur', 'draft', 'review', false],
  ['moderateur', 'draft', 'published', false],
  ['moderateur', 'archived', 'draft', false],
  ['moderateur', 'published', 'draft', false],

  // ── pretre ──
  ['pretre', 'draft', 'review', true],
  ['pretre', 'draft', 'published', true],
  ['pretre', 'draft', 'archived', true],
  ['pretre', 'review', 'published', true],
  ['pretre', 'review', 'draft', true],
  ['pretre', 'review', 'archived', true],
  ['pretre', 'published', 'draft', true],
  ['pretre', 'published', 'archived', true],
  ['pretre', 'archived', 'draft', true],

  // ── super-admin ──
  ['super-admin', 'draft', 'review', true],
  ['super-admin', 'draft', 'published', true],
  ['super-admin', 'draft', 'archived', true],
  ['super-admin', 'review', 'published', true],
  ['super-admin', 'review', 'draft', true],
  ['super-admin', 'review', 'archived', true],
  ['super-admin', 'published', 'draft', true],
  ['super-admin', 'published', 'archived', true],
  ['super-admin', 'archived', 'draft', true],

  // ── utilisateur-verifie (aucune transition autorisée) ──
  ['utilisateur-verifie', 'draft', 'review', false],
  ['utilisateur-verifie', 'draft', 'published', false],
  ['utilisateur-verifie', 'review', 'draft', false],
]

describe.each(TRANSITION_MATRIX)(
  'transition %s : %s → %s (autorisée: %s)',
  (role, fromStatut, toStatut, shouldSucceed) => {
    it(`${role} : ${fromStatut} → ${toStatut} doit ${shouldSucceed ? 'réussir' : 'échouer'}`, () => {
      const user: MockUser = { id: 99, role }
      const args = makeArgs({
        user,
        previousStatut: fromStatut,
        nextStatut: toStatut,
        extraData:
          toStatut === 'published'
            ? { titre: 'Titre', contenu: { root: {} }, paroisse: 1, categorie: 'annonce' }
            : {},
      })

      if (shouldSucceed) {
        expect(validateStatutTransition(args as any)).toBeDefined()
      } else {
        expect(() => validateStatutTransition(args as any)).toThrow()
      }
    })
  },
)

// ──────────────────────────────────────────────────────────────────────────────
// Transitions sans changement de statut
// ──────────────────────────────────────────────────────────────────────────────

describe('validateStatutTransition — statut inchangé', () => {
  it('laisse passer si statut identique', () => {
    const args = makeArgs({ user: contributeur, previousStatut: 'draft', nextStatut: 'draft' })
    expect(validateStatutTransition(args as any)).toBeDefined()
  })
})

// ──────────────────────────────────────────────────────────────────────────────
// Validation pré-publication (AC-9)
// ──────────────────────────────────────────────────────────────────────────────

describe('validateStatutTransition — validation pré-publication', () => {
  it('rejette la publication si titre manquant', () => {
    const args = makeArgs({
      user: moderateur,
      previousStatut: 'review',
      nextStatut: 'published',
      originalDoc: {
        id: 1,
        titre: null,
        contenu: { root: {} },
        paroisse: 1,
        categorie: 'annonce',
        statut: 'review',
        publishedAt: null,
      },
    })
    expect(() => validateStatutTransition(args as any)).toThrow()
  })

  it('rejette la publication si catégorie manquante', () => {
    const args = makeArgs({
      user: moderateur,
      previousStatut: 'review',
      nextStatut: 'published',
      originalDoc: {
        id: 1,
        titre: 'Test',
        contenu: { root: {} },
        paroisse: 1,
        categorie: null,
        statut: 'review',
        publishedAt: null,
      },
    })
    expect(() => validateStatutTransition(args as any)).toThrow()
  })

  it('accepte la publication si tous les champs requis sont présents', () => {
    const args = makeArgs({
      user: moderateur,
      previousStatut: 'review',
      nextStatut: 'published',
      originalDoc: {
        id: 1,
        titre: 'Messe de Noël',
        contenu: { root: { children: [] } },
        paroisse: 1,
        categorie: 'annonce',
        statut: 'review',
        publishedAt: null,
      },
    })
    expect(validateStatutTransition(args as any)).toBeDefined()
  })
})

// ──────────────────────────────────────────────────────────────────────────────
// Auto-assignation publishedAt (AC-8)
// ──────────────────────────────────────────────────────────────────────────────

describe('validateStatutTransition — publishedAt (AC-8)', () => {
  it("auto-set publishedAt à la première publication", () => {
    const args = makeArgs({
      user: moderateur,
      previousStatut: 'review',
      nextStatut: 'published',
      originalDoc: {
        id: 1,
        titre: 'Titre',
        contenu: { root: {} },
        paroisse: 1,
        categorie: 'annonce',
        statut: 'review',
        publishedAt: null,
      },
    })
    const result = validateStatutTransition(args as any)
    expect((result as Record<string, unknown>).publishedAt).toBeTruthy()
  })

  it("ne ré-écrase pas publishedAt si déjà défini", () => {
    const existingDate = '2026-01-15T10:00:00.000Z'
    const args = makeArgs({
      user: pretre,
      previousStatut: 'archived',
      nextStatut: 'draft',
      originalDoc: {
        id: 1,
        titre: 'Titre',
        contenu: { root: {} },
        paroisse: 1,
        categorie: 'annonce',
        statut: 'archived',
        publishedAt: existingDate,
      },
      extraData: { publishedAt: '2026-05-01T00:00:00.000Z' },
    })
    const result = validateStatutTransition(args as any)
    expect((result as Record<string, unknown>).publishedAt).toBe(existingDate)
  })
})

// ──────────────────────────────────────────────────────────────────────────────
// Rate limit (AC sécurité)
// ──────────────────────────────────────────────────────────────────────────────

describe('validateStatutTransition — rate limit', () => {
  beforeEach(() => {
    rateMap.clear()
  })

  it(`bloque après ${String(RATE_LIMIT)} transitions (retourne 429)`, () => {
    const userId = '999'
    const user: MockUser = { id: parseInt(userId), role: 'contributeur' }

    // Remplir la fenêtre de rate limit
    rateMap.set(userId, { count: RATE_LIMIT, resetAt: Date.now() + 3_600_000 })

    const args = makeArgs({ user, previousStatut: 'draft', nextStatut: 'review' })

    let thrownError: Error | null = null
    try {
      validateStatutTransition(args as any)
    } catch (e) {
      thrownError = e as Error
    }

    expect(thrownError).not.toBeNull()
    expect(thrownError?.message).toMatch(/transitions de statut/i)
  })

  it('permet exactement RATE_LIMIT transitions dans la fenêtre', () => {
    rateMap.clear()
    const user: MockUser = { id: 888, role: 'contributeur' }

    // 1 à RATE_LIMIT - 1 : ok
    for (let i = 0; i < RATE_LIMIT - 1; i++) {
      rateMap.set(String(user.id), {
        count: i,
        resetAt: Date.now() + 3_600_000,
      })
      const args = makeArgs({ user, previousStatut: 'draft', nextStatut: 'review' })
      // Pas d'erreur attendue
      expect(validateStatutTransition(args as any)).toBeDefined()
    }
  })
})

// ──────────────────────────────────────────────────────────────────────────────
// Audit log (AC sécurité)
// ──────────────────────────────────────────────────────────────────────────────

describe('validateStatutTransition — audit log', () => {
  beforeEach(() => {
    vi.mocked(logTransition).mockClear()
    rateMap.clear()
  })

  it('crée une entrée audit pour chaque transition valide', () => {
    const args = makeArgs({ user: contributeur, previousStatut: 'draft', nextStatut: 'review' })
    validateStatutTransition(args as any)
    expect(logTransition).toHaveBeenCalledOnce()
    expect(logTransition).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        from: 'draft',
        to: 'review',
        role: 'contributeur',
      }),
    )
  })

  it("ne crée pas d'entrée audit si statut inchangé", () => {
    const args = makeArgs({ user: contributeur, previousStatut: 'draft', nextStatut: 'draft' })
    validateStatutTransition(args as any)
    expect(logTransition).not.toHaveBeenCalled()
  })
})

// ──────────────────────────────────────────────────────────────────────────────
// Utilisateur non authentifié
// ──────────────────────────────────────────────────────────────────────────────

describe('validateStatutTransition — utilisateur non authentifié', () => {
  it('rejette toute transition si req.user est null', () => {
    const args = makeArgs({ user: null, previousStatut: 'draft', nextStatut: 'review' })
    expect(() => validateStatutTransition(args as any)).toThrow()
  })
})
