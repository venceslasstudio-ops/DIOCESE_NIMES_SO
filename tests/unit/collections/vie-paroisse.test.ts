import { describe, it, expect, vi } from 'vitest'

// ─── Mocks pour les modules Payload (doit précéder les imports) ───────────────

vi.mock('@payloadcms/richtext-lexical', () => ({
  lexicalEditor: vi.fn(() => ({})),
  BoldFeature: vi.fn(() => ({})),
  ItalicFeature: vi.fn(() => ({})),
  ParagraphFeature: vi.fn(() => ({})),
}))

vi.mock('payload', () => {
  class ValidationError extends Error {
    errors: { path: string; message: string }[]
    constructor({ errors }: { errors: { path: string; message: string }[] }) {
      super(errors[0]?.message ?? 'Validation error')
      this.name = 'ValidationError'
      this.errors = errors
    }
  }
  class APIError extends Error {
    status: number
    constructor(message: string, status = 400) {
      super(message)
      this.name = 'APIError'
      this.status = status
    }
  }
  return { ValidationError, APIError }
})

// Mocks modules tiers chargés transitivement via notifyVieParoissePublished
vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn() },
  getLogger: vi.fn(() => ({ info: vi.fn(), error: vi.fn() })),
}))

vi.mock('@/lib/notifications/notification-stub', () => ({
  sendVieParoisseNotification: vi.fn().mockResolvedValue(undefined),
  sendAnnonceNotification: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('@/lib/notifications/pending-payload-types', () => ({}))

// ─── Imports ──────────────────────────────────────────────────────────────────

import { VieParoisse } from '@/collections/VieParoisse'
import { validateParoisseContrib } from '@/hooks/validateParoisseContrib'
import {
  slugify,
  sanitizeName,
  validateVieParoisse,
  generateSlugVieParoisse,
} from '@/hooks/validateVieParoisse'
import { getNomAffiche } from '@/lib/vie-paroisse/nom-affiche'

// ─── Types locaux pour les assertions ────────────────────────────────────────

interface HookData {
  commentairesInternes?: string
  statut?: string
  slug?: string
  nomPrincipal?: string
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const makeUser = (role: string, paroisses: string[] = []) => ({
  id: 1,
  role,
  paroissesContrib: paroisses.map((slug) => ({ slug })),
})

const makeUserWithIds = (role: string, paroisseIds: number[] = []) => ({
  id: 1,
  role,
  paroissesContrib: paroisseIds.map((id) => ({ id, slug: `paroisse-${id.toString()}` })),
})

const makeReq = (user: ReturnType<typeof makeUser> | null = null, payloadMock = {}) => ({
  user,
  payload: {
    find: vi.fn().mockResolvedValue({ docs: [], totalDocs: 0 }),
    ...payloadMock,
  },
})

// ─── slugify ──────────────────────────────────────────────────────────────────

describe('slugify', () => {
  it('met en minuscules', () => {
    expect(slugify('DUPONT')).toBe('dupont')
  })

  it('supprime les accents', () => {
    expect(slugify('Élodie')).toBe('elodie')
  })

  it('remplace les espaces par des tirets', () => {
    expect(slugify('marie dupont')).toBe('marie-dupont')
  })

  it('supprime les tirets en tête et queue', () => {
    expect(slugify('-foo-')).toBe('foo')
  })

  it('remplace les caractères spéciaux', () => {
    expect(slugify("Jean-Pierre d'Arc")).toBe('jean-pierre-d-arc')
  })
})

// ─── sanitizeName ─────────────────────────────────────────────────────────────

describe('sanitizeName', () => {
  it('tronque à 100 caractères', () => {
    const long = 'A'.repeat(150)
    expect(sanitizeName(long)).toHaveLength(100)
  })

  it('supprime les balises HTML (garde le texte)', () => {
    expect(sanitizeName('<b>Jean</b> <script>alert(1)</script>Martin')).toBe('Jean Martin')
  })

  it('supprime les caractères de contrôle', () => {
    expect(sanitizeName('Jean\x00Martin')).toBe('JeanMartin')
  })

  it('normalise les espaces en tête/queue', () => {
    expect(sanitizeName('  Jean  ')).toBe('Jean')
  })
})

// ─── validateVieParoisse (beforeChange) ───────────────────────────────────────

describe('validateVieParoisse', () => {
  it('refuse une date future', () => {
    const tomorrow = new Date(Date.now() + 86400000).toISOString()
    const req = makeReq(makeUser('pretre'))

    expect(() => {
      validateVieParoisse({
        data: { dateEvenement: tomorrow },
        req: req as never,
        operation: 'create',
        context: {},
        collection: {} as never,
        originalDoc: undefined,
      })
    }).toThrow('futur')
  })

  it('refuse une date avant 1900', () => {
    const req = makeReq(makeUser('pretre'))

    expect(() => {
      validateVieParoisse({
        data: { dateEvenement: '1899-12-31T00:00:00.000Z' },
        req: req as never,
        operation: 'create',
        context: {},
        collection: {} as never,
        originalDoc: undefined,
      })
    }).toThrow('1900')
  })

  it('accepte une date valide dans le passé', () => {
    const req = makeReq(makeUser('pretre'))
    const result: unknown = validateVieParoisse({
      data: { dateEvenement: '2025-01-15T00:00:00.000Z' },
      req: req as never,
      operation: 'create',
      context: {},
      collection: {} as never,
      originalDoc: undefined,
    })
    expect(result).toBeDefined()
  })

  it('ajoute un warning si photo sans consentement', () => {
    const req = makeReq(makeUser('pretre'))
    const result = validateVieParoisse({
      data: { photo: 1, consentementPhoto: false },
      req: req as never,
      operation: 'create',
      context: {},
      collection: {} as never,
      originalDoc: undefined,
    }) as HookData
    expect(result.commentairesInternes).toContain('consentement non obtenu')
  })

  it('ajoute un warning mariage sans nomSecondaire', () => {
    const req = makeReq(makeUser('pretre'))
    const result = validateVieParoisse({
      data: { type: 'mariage', nomSecondaire: '' },
      req: req as never,
      operation: 'create',
      context: {},
      collection: {} as never,
      originalDoc: undefined,
    }) as HookData
    expect(result.commentairesInternes).toContain('second marié')
  })

  it('empêche un contributeur de publier directement', () => {
    const req = makeReq(makeUser('contributeur', ['bethleem']))
    const result = validateVieParoisse({
      data: { statut: 'published' },
      req: req as never,
      operation: 'create',
      context: {},
      collection: {} as never,
      originalDoc: undefined,
    }) as HookData
    expect(result.statut).toBe('draft')
  })

  it('laisse un pretre publier directement', () => {
    const req = makeReq(makeUser('pretre'))
    const result = validateVieParoisse({
      data: { statut: 'published' },
      req: req as never,
      operation: 'create',
      context: {},
      collection: {} as never,
      originalDoc: undefined,
    }) as HookData
    expect(result.statut).toBe('published')
  })

  it('laisse super-admin publier directement', () => {
    const req = makeReq(makeUser('super-admin'))
    const result = validateVieParoisse({
      data: { statut: 'published' },
      req: req as never,
      operation: 'create',
      context: {},
      collection: {} as never,
      originalDoc: undefined,
    }) as HookData
    expect(result.statut).toBe('published')
  })
})

// ─── generateSlugVieParoisse (beforeValidate) ─────────────────────────────────

describe('generateSlugVieParoisse', () => {
  it('génère un slug <type>-<nom>-<year>', async () => {
    const req = makeReq(makeUser('pretre'))
    const result = (await generateSlugVieParoisse({
      data: {
        type: 'deces',
        nomPrincipal: 'Marie Dupont',
        dateEvenement: '2025-03-15T00:00:00.000Z',
      },
      req: req as never,
      operation: 'create',
      context: {},
      collection: {} as never,
      originalDoc: undefined,
    })) as HookData
    expect(result.slug).toBe('deces-marie-dupont-2025')
  })

  it('génère un slug avec accents supprimés', async () => {
    const req = makeReq(makeUser('pretre'))
    const result = (await generateSlugVieParoisse({
      data: {
        type: 'bapteme',
        nomPrincipal: 'Éléonore Châtillon',
        dateEvenement: '2024-12-01T00:00:00.000Z',
      },
      req: req as never,
      operation: 'create',
      context: {},
      collection: {} as never,
      originalDoc: undefined,
    })) as HookData
    expect(result.slug).toBe('bapteme-eleonore-chatillon-2024')
  })

  it('ajoute un suffixe -2 en cas de collision', async () => {
    const reqWithExisting = makeReq(makeUser('pretre'), {
      find: vi
        .fn()
        .mockResolvedValueOnce({ docs: [{ id: 99 }], totalDocs: 1 })
        .mockResolvedValueOnce({ docs: [], totalDocs: 0 }),
    })
    const result = (await generateSlugVieParoisse({
      data: {
        type: 'mariage',
        nomPrincipal: 'Jean Martin',
        dateEvenement: '2025-06-01T00:00:00.000Z',
      },
      req: reqWithExisting as never,
      operation: 'create',
      context: {},
      collection: {} as never,
      originalDoc: undefined,
    })) as HookData
    expect(result.slug).toBe('mariage-jean-martin-2025-2')
  })

  it('sanitize nomPrincipal', async () => {
    const req = makeReq(makeUser('pretre'))
    const result = (await generateSlugVieParoisse({
      data: {
        type: 'deces',
        nomPrincipal: '<script>alert("xss")</script>Jean Dupont',
        dateEvenement: '2025-01-01T00:00:00.000Z',
      },
      req: req as never,
      operation: 'create',
      context: {},
      collection: {} as never,
      originalDoc: undefined,
    })) as HookData
    expect(result.nomPrincipal).toBe('Jean Dupont')
  })
})

// ─── RBAC — access control (via config VieParoisse) ──────────────────────────

// Type pour appeler les fonctions access de Payload en test
interface AccessFnArg {
  req: { user: unknown }
  doc?: unknown
}
type AccessFn = (arg: AccessFnArg) => unknown

function getAccessFn(name: 'read' | 'create' | 'update' | 'delete'): AccessFn {
  const fn = VieParoisse.access?.[name]
  if (typeof fn !== 'function') throw new Error(`VieParoisse.access.${name} undefined`)
  return fn as AccessFn
}

describe('VieParoisse access control', () => {
  const readAccess = getAccessFn('read')
  const createAccess = getAccessFn('create')
  const updateAccess = getAccessFn('update')
  const deleteAccess = getAccessFn('delete')

  describe('read', () => {
    it('pretre voit tout (retourne true)', () => {
      const result = readAccess({ req: { user: makeUser('pretre') }, doc: {} })
      expect(result).toBe(true)
    })

    it('moderateur voit tout (retourne true)', () => {
      const result = readAccess({ req: { user: makeUser('moderateur') }, doc: {} })
      expect(result).toBe(true)
    })

    it('super-admin voit tout (retourne true)', () => {
      const result = readAccess({ req: { user: makeUser('super-admin') }, doc: {} })
      expect(result).toBe(true)
    })

    it('utilisateur anonyme → where publié + consentement', () => {
      const result = readAccess({ req: { user: null }, doc: {} })
      expect(result).toHaveProperty('and')
    })

    it('contributeur → where avec paroisses', () => {
      const result = readAccess({ req: { user: makeUser('contributeur', ['bethleem']) }, doc: {} })
      expect(result).toHaveProperty('or')
    })
  })

  describe('create', () => {
    it('pretre peut créer', () => {
      expect(createAccess({ req: { user: makeUser('pretre') } })).toBe(true)
    })

    it('super-admin peut créer', () => {
      expect(createAccess({ req: { user: makeUser('super-admin') } })).toBe(true)
    })

    it('contributeur avec paroisse peut créer', () => {
      expect(createAccess({ req: { user: makeUser('contributeur', ['bethleem']) } })).toBe(true)
    })

    it('contributeur sans paroisse ne peut pas créer', () => {
      expect(createAccess({ req: { user: makeUser('contributeur', []) } })).toBe(false)
    })

    it('utilisateur ordinaire ne peut pas créer', () => {
      expect(createAccess({ req: { user: makeUser('utilisateur') } })).toBe(false)
    })

    it('anonyme ne peut pas créer', () => {
      expect(createAccess({ req: { user: null } })).toBe(false)
    })
  })

  describe('update', () => {
    it('pretre peut toujours mettre à jour', () => {
      expect(updateAccess({ req: { user: makeUser('pretre') } })).toBe(true)
    })

    it('super-admin peut toujours mettre à jour', () => {
      expect(updateAccess({ req: { user: makeUser('super-admin') } })).toBe(true)
    })

    it('contributeur avec paroisse → where avec filtre 24h', () => {
      const result = updateAccess({ req: { user: makeUser('contributeur', ['bethleem']) } })
      expect(result).toHaveProperty('and')
    })

    it('contributeur sans paroisse → false', () => {
      expect(updateAccess({ req: { user: makeUser('contributeur', []) } })).toBe(false)
    })

    it('utilisateur ordinaire → false', () => {
      expect(updateAccess({ req: { user: makeUser('utilisateur') } })).toBe(false)
    })
  })

  describe('delete', () => {
    it('pretre peut supprimer', () => {
      expect(deleteAccess({ req: { user: makeUser('pretre') } })).toBe(true)
    })

    it('super-admin peut supprimer', () => {
      expect(deleteAccess({ req: { user: makeUser('super-admin') } })).toBe(true)
    })

    it('contributeur ne peut pas supprimer', () => {
      expect(deleteAccess({ req: { user: makeUser('contributeur', ['bethleem']) } })).toBe(false)
    })

    it('utilisateur ordinaire ne peut pas supprimer', () => {
      expect(deleteAccess({ req: { user: makeUser('utilisateur') } })).toBe(false)
    })
  })
})

// ─── Hook afterRead — masquage photo RGPD ─────────────────────────────────────

describe('afterRead — masquage photo RGPD', () => {
  interface AfterReadArg {
    doc: { photo: unknown; consentementPhoto: boolean }
    req: { user: ReturnType<typeof makeUser> | null }
  }
  type AfterReadHookFn = (args: AfterReadArg) => { photo: unknown }

  function getAfterReadHook(): AfterReadHookFn {
    const hooks = VieParoisse.hooks?.afterRead
    const fn = Array.isArray(hooks) ? hooks[0] : undefined
    if (typeof fn !== 'function') throw new Error('VieParoisse afterRead hook not found')
    return fn as AfterReadHookFn
  }
  const afterReadHook = getAfterReadHook()

  it('masque photo si consentementPhoto === false et utilisateur anonyme', () => {
    const doc = { photo: { id: 1, url: 'test.jpg' }, consentementPhoto: false }
    const result = afterReadHook({ doc, req: { user: null } })
    expect(result.photo).toBeNull()
  })

  it('masque photo si consentementPhoto === false et utilisateur ordinaire', () => {
    const doc = { photo: { id: 1 }, consentementPhoto: false }
    const result = afterReadHook({ doc, req: { user: makeUser('utilisateur') } })
    expect(result.photo).toBeNull()
  })

  it('expose photo si consentementPhoto === true et utilisateur anonyme', () => {
    const doc = { photo: { id: 1, url: 'test.jpg' }, consentementPhoto: true }
    const result = afterReadHook({ doc, req: { user: null } })
    expect(result.photo).toEqual({ id: 1, url: 'test.jpg' })
  })

  it('expose photo pour pretre même sans consentement', () => {
    const doc = { photo: { id: 1, url: 'admin.jpg' }, consentementPhoto: false }
    const result = afterReadHook({ doc, req: { user: makeUser('pretre') } })
    expect(result.photo).toEqual({ id: 1, url: 'admin.jpg' })
  })

  it('expose photo pour moderateur même sans consentement', () => {
    const doc = { photo: { id: 1 }, consentementPhoto: false }
    const result = afterReadHook({ doc, req: { user: makeUser('moderateur') } })
    expect(result.photo).toEqual({ id: 1 })
  })

  it('expose photo pour super-admin même sans consentement', () => {
    const doc = { photo: { id: 1 }, consentementPhoto: false }
    const result = afterReadHook({ doc, req: { user: makeUser('super-admin') } })
    expect(result.photo).toEqual({ id: 1 })
  })
})

// ─── validateParoisseContrib — restriction paroisse contributeur ──────────────

describe('validateParoisseContrib', () => {
  it('accepte le contributeur dont la paroisse correspond', () => {
    const req = makeReq(makeUserWithIds('contributeur', [1]))
    expect(() => {
      validateParoisseContrib({
        data: { paroisse: 1 },
        req: req as never,
        operation: 'create',
        context: {},
        collection: {} as never,
        originalDoc: undefined,
      })
    }).not.toThrow()
  })

  it('bloque le contributeur dont la paroisse ne correspond pas', () => {
    const req = makeReq(makeUserWithIds('contributeur', [2]))
    expect(() => {
      validateParoisseContrib({
        data: { paroisse: 1 },
        req: req as never,
        operation: 'create',
        context: {},
        collection: {} as never,
        originalDoc: undefined,
      })
    }).toThrow()
  })

  it('laisse passer le pretre (non contributeur)', () => {
    const req = makeReq(makeUser('pretre'))
    expect(() => {
      validateParoisseContrib({
        data: { paroisse: 99 },
        req: req as never,
        operation: 'create',
        context: {},
        collection: {} as never,
        originalDoc: undefined,
      })
    }).not.toThrow()
  })

  it('laisse passer si paroisse non fournie', () => {
    const req = makeReq(makeUserWithIds('contributeur', [1]))
    expect(() => {
      validateParoisseContrib({
        data: {},
        req: req as never,
        operation: 'create',
        context: {},
        collection: {} as never,
        originalDoc: undefined,
      })
    }).not.toThrow()
  })
})

// ─── commentairesInternes — reset à chaque save (pas d'accumulation) ──────────

describe('commentairesInternes reset', () => {
  it("régénère les warnings à partir de l'état courant (pas d'accumulation)", () => {
    const req = makeReq(makeUser('pretre'))
    // Premier save avec photo sans consentement
    const result1 = validateVieParoisse({
      data: { photo: 1, consentementPhoto: false },
      req: req as never,
      operation: 'create',
      context: {},
      collection: {} as never,
      originalDoc: undefined,
    }) as HookData
    expect(result1.commentairesInternes).toContain('consentement non obtenu')

    // Deuxième save — même état (simule un re-save)
    const result2 = validateVieParoisse({
      data: { photo: 1, consentementPhoto: false },
      req: req as never,
      operation: 'update',
      context: {},
      collection: {} as never,
      originalDoc: { commentairesInternes: result1.commentairesInternes } as never,
    }) as HookData
    // Le warning ne doit pas être dupliqué
    const occurrences =
      (result2.commentairesInternes ?? '').split('consentement non obtenu').length - 1
    expect(occurrences).toBe(1)
  })

  it('efface les warnings quand les problèmes sont résolus', () => {
    const req = makeReq(makeUser('pretre'))
    const result = validateVieParoisse({
      data: { photo: null, consentementPhoto: true },
      req: req as never,
      operation: 'update',
      context: {},
      collection: {} as never,
      originalDoc: {
        commentairesInternes: 'Photo uploadée mais consentement non obtenu — photo non publiée',
      } as never,
    }) as HookData
    expect(result.commentairesInternes).toBeUndefined()
  })
})

// ─── generateSlugVieParoisse — fallback timestamp après MAX tentatives ─────────

describe('generateSlugVieParoisse — slug loop exhaustion', () => {
  it('génère un slug avec fallback timestamp si toutes les tentatives sont épuisées', async () => {
    // Simule 20 collisions consécutives
    const reqWithFullCollisions = makeReq(makeUser('pretre'), {
      find: vi.fn().mockResolvedValue({ docs: [{ id: 99 }], totalDocs: 1 }),
    })
    const result = (await generateSlugVieParoisse({
      data: {
        type: 'deces',
        nomPrincipal: 'Jean Martin',
        dateEvenement: '2025-01-01T00:00:00.000Z',
      },
      req: reqWithFullCollisions as never,
      operation: 'create',
      context: {},
      collection: {} as never,
      originalDoc: undefined,
    })) as HookData
    // Le slug doit exister et commencer par la base attendue
    expect(result.slug).toMatch(/^deces-jean-martin-2025-/)
  })
})

// ─── getNomAffiche (intégration avec consentementPublication) ─────────────────

describe('getNomAffiche — matrice consentement × sessions', () => {
  it('consentement accordé : nom complet visible', () => {
    expect(getNomAffiche('Marie Dupont', true)).toBe('Marie Dupont')
  })

  it('consentement refusé : prénom + initiale', () => {
    expect(getNomAffiche('Marie Dupont', false)).toBe('Marie D.')
  })

  it('consentement refusé + prénom seul : prénom intact', () => {
    expect(getNomAffiche('Pierre', false)).toBe('Pierre')
  })

  it('consentement refusé + nom composé multi-mots', () => {
    expect(getNomAffiche('Anne-Marie de la Fontaine', false)).toBe('Anne-Marie F.')
  })
})
