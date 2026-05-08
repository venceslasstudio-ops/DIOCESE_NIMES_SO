/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-base-to-string */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { PayloadRequest } from 'payload'

// ── Mocks (vi.hoisted pour éviter le problème de hoisting de vi.mock) ────────

const mockEmailSend = vi.hoisted(() => vi.fn().mockResolvedValue({ id: 'test-email-id' }))
const mockSendAnnonceNotification = vi.hoisted(() => vi.fn().mockResolvedValue(undefined))

vi.mock('../../../lib/email/resend', () => ({
  sendEmail: mockEmailSend,
}))

vi.mock('../../../lib/notifications/notification-stub', () => ({
  sendAnnonceNotification: mockSendAnnonceNotification,
}))

vi.mock('../../../lib/env', () => ({
  getEnv: vi.fn().mockReturnValue({
    NEXT_PUBLIC_SITE_URL: 'https://nimes-sud.catholique.fr',
    RESEND_FROM_EMAIL: 'noreply@nimes-sud.catholique.fr',
    RESEND_REPLY_TO: 'contact@nimes-sud.catholique.fr',
    RESEND_API_KEY: 'test-key',
  }),
}))

vi.mock('../../../lib/logger', () => ({
  getLogger: vi.fn().mockReturnValue({
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    child: vi.fn().mockReturnThis(),
  }),
}))

// ── Import après mocks ────────────────────────────────────────────────────────

import { notifyModerationWorkflow } from '../../../hooks/notifyModerationWorkflow'
import type { Annonce } from '@/lib/notifications/pending-payload-types'

// ── Helpers ───────────────────────────────────────────────────────────────────

function makeAnnonce(overrides: Partial<Annonce> = {}): Annonce {
  return {
    id: 42,
    titre: 'Messe de Noël',
    slug: 'messe-de-noel',
    contenu: null,
    extrait: null,
    paroisse: 1,
    categorie: 'annonce',
    statut: 'review',
    auteur: 7,
    lienExterne: null,
    dateExpiration: null,
    publishedAt: null,
    commentaireModeration: null,
    updatedAt: '2026-05-08T10:00:00.000Z',
    createdAt: '2026-05-08T09:00:00.000Z',
    ...overrides,
  }
}

const mockModerateurDoc = { id: 10, email: 'modo@paroisse.fr', role: 'moderateur' }
const mockPretreDoc = { id: 11, email: 'pretre@paroisse.fr', role: 'pretre' }
const mockAuteurDoc = { id: 7, email: 'contrib@paroisse.fr', role: 'contributeur' }

function makePayload({
  findResult = [mockModerateurDoc, mockPretreDoc],
  findByIDResult = mockAuteurDoc,
}: {
  findResult?: unknown[]
  findByIDResult?: unknown
} = {}) {
  return {
    find: vi.fn().mockResolvedValue({ docs: findResult, totalDocs: findResult.length }),
    findByID: vi.fn().mockResolvedValue(findByIDResult),
  }
}

function makeArgs({
  doc,
  previousDoc,
  payload,
}: {
  doc: Annonce
  previousDoc: Partial<Annonce>
  payload?: ReturnType<typeof makePayload>
}) {
  return {
    doc,
    previousDoc,
    req: { payload: payload ?? makePayload() } as unknown as PayloadRequest,
    collection: {} as any,
    context: {} as any,
    operation: 'update' as const,
  }
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('notifyModerationWorkflow — statut → review (AC-3)', () => {
  beforeEach(() => {
    mockEmailSend.mockClear()
  })

  it('envoie un email aux modérateurs quand statut passe à review', async () => {
    const doc = makeAnnonce({ statut: 'review' })
    const previousDoc: Partial<Annonce> = { statut: 'draft' }
    const payload = makePayload()

    notifyModerationWorkflow(makeArgs({ doc, previousDoc, payload }) as any)

    // Fire-and-forget : attendre un tick
    await new Promise((r) => setTimeout(r, 10))

    expect(payload.find).toHaveBeenCalledWith(
      expect.objectContaining({ collection: 'utilisateurs' }),
    )
    expect(mockEmailSend).toHaveBeenCalledOnce()
    const callArgs = mockEmailSend.mock.calls[0]?.[0] as Record<string, unknown> | undefined
    expect(String(callArgs?.subject ?? '')).toContain('Messe de Noël')
    expect(String(callArgs?.subject ?? '')).toContain('validation')
    // Sécurité : pas de contenu Lexical dans le body
    expect(String(callArgs?.html ?? '')).not.toContain('"root"')
  })

  it("ne s'envoie pas si aucun modérateur/prêtre trouvé", async () => {
    const doc = makeAnnonce({ statut: 'review' })
    const previousDoc: Partial<Annonce> = { statut: 'draft' }
    const payload = makePayload({ findResult: [] })

    notifyModerationWorkflow(makeArgs({ doc, previousDoc, payload }) as any)
    await new Promise((r) => setTimeout(r, 10))

    expect(mockEmailSend).not.toHaveBeenCalled()
  })

  it("ne s'envoie pas si statut n'a pas changé", async () => {
    const doc = makeAnnonce({ statut: 'review' })
    const previousDoc: Partial<Annonce> = { statut: 'review' }

    notifyModerationWorkflow(makeArgs({ doc, previousDoc }) as any)
    await new Promise((r) => setTimeout(r, 10))

    expect(mockEmailSend).not.toHaveBeenCalled()
  })
})

describe('notifyModerationWorkflow — refus (statut draft depuis review) (AC-6)', () => {
  beforeEach(() => {
    mockEmailSend.mockClear()
  })

  it("envoie un email à l'auteur avec la raison de refus", async () => {
    const doc = makeAnnonce({
      statut: 'draft',
      auteur: 7,
      commentaireModeration: 'Contenu inapproprié.',
    })
    const previousDoc: Partial<Annonce> = { statut: 'review' }
    const payload = makePayload()

    notifyModerationWorkflow(makeArgs({ doc, previousDoc, payload }) as any)
    await new Promise((r) => setTimeout(r, 10))

    expect(payload.findByID).toHaveBeenCalledWith(
      expect.objectContaining({ collection: 'utilisateurs', id: 7 }),
    )
    expect(mockEmailSend).toHaveBeenCalledOnce()
    const callArgs = mockEmailSend.mock.calls[0]?.[0] as Record<string, unknown> | undefined
    expect(String(callArgs?.subject ?? '')).toContain('refusée')
    expect(String(callArgs?.html ?? '')).toContain('Contenu inapproprié.')
  })

  it("n'envoie pas si le refus ne vient pas de review", async () => {
    const doc = makeAnnonce({ statut: 'draft', auteur: 7 })
    const previousDoc: Partial<Annonce> = { statut: 'published' }

    notifyModerationWorkflow(makeArgs({ doc, previousDoc }) as any)
    await new Promise((r) => setTimeout(r, 10))

    expect(mockEmailSend).not.toHaveBeenCalled()
  })

  it("fonctionne même sans commentaireModeration", async () => {
    const doc = makeAnnonce({
      statut: 'draft',
      auteur: 7,
      commentaireModeration: null,
    })
    const previousDoc: Partial<Annonce> = { statut: 'review' }
    const payload = makePayload()

    notifyModerationWorkflow(makeArgs({ doc, previousDoc, payload }) as any)
    await new Promise((r) => setTimeout(r, 10))

    expect(mockEmailSend).toHaveBeenCalledOnce()
    const callArgs = mockEmailSend.mock.calls[0]?.[0] as Record<string, unknown> | undefined
    // Sans raison, le message reste propre
    expect(String(callArgs?.html ?? '')).not.toContain('<strong>Raison :</strong>')
  })

  it("ne s'envoie pas si auteur non trouvable", async () => {
    const doc = makeAnnonce({ statut: 'draft', auteur: undefined })
    const previousDoc: Partial<Annonce> = { statut: 'review' }

    notifyModerationWorkflow(makeArgs({ doc, previousDoc }) as any)
    await new Promise((r) => setTimeout(r, 10))

    expect(mockEmailSend).not.toHaveBeenCalled()
  })
})

describe('notifyModerationWorkflow — publication (AC-4)', () => {
  beforeEach(() => {
    mockSendAnnonceNotification.mockClear()
    mockEmailSend.mockClear()
  })

  it('appelle sendAnnonceNotification quand statut passe à published', async () => {
    const doc = makeAnnonce({ statut: 'published' })
    const previousDoc: Partial<Annonce> = { statut: 'review' }

    notifyModerationWorkflow(makeArgs({ doc, previousDoc }) as any)
    await new Promise((r) => setTimeout(r, 10))

    expect(mockSendAnnonceNotification).toHaveBeenCalledOnce()
    expect(mockSendAnnonceNotification).toHaveBeenCalledWith(doc)
  })

  it("ne rappelle pas sendAnnonceNotification si déjà published", async () => {
    const doc = makeAnnonce({ statut: 'published' })
    const previousDoc: Partial<Annonce> = { statut: 'published' }

    notifyModerationWorkflow(makeArgs({ doc, previousDoc }) as any)
    await new Promise((r) => setTimeout(r, 10))

    expect(mockSendAnnonceNotification).not.toHaveBeenCalled()
  })
})

describe('notifyModerationWorkflow — sécurité email (AC sécurité)', () => {
  it("n'inclut pas de contenu Lexical dans l'email de révision", async () => {
    const doc = makeAnnonce({
      statut: 'review',
      contenu: {
        root: {
          children: [{ type: 'paragraph', children: [{ type: 'text', text: 'CONTENU SECRET' }] }],
        },
      },
    })
    const previousDoc: Partial<Annonce> = { statut: 'draft' }
    const payload = makePayload()

    notifyModerationWorkflow(makeArgs({ doc, previousDoc, payload }) as any)
    await new Promise((r) => setTimeout(r, 10))

    const callArgs = mockEmailSend.mock.calls[0]?.[0] as Record<string, unknown> | undefined
    expect(String(callArgs?.html ?? '')).not.toContain('CONTENU SECRET')
  })
})
