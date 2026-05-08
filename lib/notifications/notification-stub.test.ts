import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock lib/logger avant tout import qui l'utilise
vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn(),
    trace: vi.fn(),
    fatal: vi.fn(),
    child: vi.fn().mockReturnThis(),
  },
}))

// Mock fetch global : les stubs ne doivent faire AUCUN appel réseau
const mockFetch = vi.fn()
vi.stubGlobal('fetch', mockFetch)

import { logger } from '@/lib/logger'
import { sendAnnonceNotification, sendVieParoisseNotification } from './notification-stub'
import { enqueueNotification } from './notification-queue'
import { addToDigestQueue } from './digest-queue'
import type { Annonce, VieParoisse } from './pending-payload-types'

const mockAnnonce: Annonce = {
  id: 1,
  titre: 'Test annonce',
  paroisse: 42,
  updatedAt: '2026-01-01T00:00:00.000Z',
  createdAt: '2026-01-01T00:00:00.000Z',
}

const mockItem: VieParoisse = {
  id: 2,
  type: 'bapteme',
  nomPrincipal: 'Jean Dupont',
  paroisse: 42,
  updatedAt: '2026-01-01T00:00:00.000Z',
  createdAt: '2026-01-01T00:00:00.000Z',
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('sendAnnonceNotification (stub)', () => {
  it("ne lance pas d'erreur", async () => {
    await expect(sendAnnonceNotification(mockAnnonce)).resolves.toBeUndefined()
  })

  it('appelle logger.info avec la structure attendue', async () => {
    await sendAnnonceNotification(mockAnnonce)
    expect(logger.info).toHaveBeenCalledOnce()
    const [ctx, msg] = (logger.info as ReturnType<typeof vi.fn>).mock.calls[0] as [
      Record<string, unknown>,
      string,
    ]
    expect(ctx).toMatchObject({
      type: 'annonce_published',
      annonceId: mockAnnonce.id,
      titre: mockAnnonce.titre,
      stub_invoked: true,
    })
    expect(msg).toContain('[STUB]')
  })

  it('ne fait aucun appel fetch réseau', async () => {
    await sendAnnonceNotification(mockAnnonce)
    expect(mockFetch).not.toHaveBeenCalled()
  })

  it('fonctionne avec une paroisse résolue en objet', async () => {
    const annonceWithObj: Annonce = {
      ...mockAnnonce,
      paroisse: { id: 99, nom: 'Bethléem', slug: 'bethleem', updatedAt: '', createdAt: '' },
    }
    await expect(sendAnnonceNotification(annonceWithObj)).resolves.toBeUndefined()
  })
})

describe('sendVieParoisseNotification (stub)', () => {
  it("ne lance pas d'erreur", async () => {
    await expect(sendVieParoisseNotification(mockItem)).resolves.toBeUndefined()
  })

  it('appelle logger.info avec la structure attendue', async () => {
    await sendVieParoisseNotification(mockItem)
    expect(logger.info).toHaveBeenCalledOnce()
    const [ctx, msg] = (logger.info as ReturnType<typeof vi.fn>).mock.calls[0] as [
      Record<string, unknown>,
      string,
    ]
    expect(ctx).toMatchObject({
      type: 'vie_paroisse_published',
      itemId: mockItem.id,
      typeEvenement: mockItem.type,
      stub_invoked: true,
    })
    expect(msg).toContain('[STUB]')
  })

  it('ne fait aucun appel fetch réseau', async () => {
    await sendVieParoisseNotification(mockItem)
    expect(mockFetch).not.toHaveBeenCalled()
  })

  it('fonctionne avec une paroisse résolue en objet', async () => {
    const itemWithObj: VieParoisse = {
      ...mockItem,
      paroisse: { id: 99, nom: 'Saint-Pierre', slug: 'saint-pierre', updatedAt: '', createdAt: '' },
    }
    await expect(sendVieParoisseNotification(itemWithObj)).resolves.toBeUndefined()
  })
})

describe('enqueueNotification (stub)', () => {
  it("ne lance pas d'erreur", async () => {
    await expect(
      enqueueNotification({
        type: 'annonce',
        targetParoisses: ['bethleem'],
        title: 'Test',
        body: 'Corps du message',
        url: '/annonces/test',
      }),
    ).resolves.toBeUndefined()
  })

  it('appelle logger.info', async () => {
    await enqueueNotification({
      type: 'annonce',
      targetParoisses: ['bethleem', 'saint-pierre'],
      title: 'Test',
      body: 'Corps',
      url: '/annonces/test',
    })
    expect(logger.info).toHaveBeenCalledOnce()
    const [ctx] = (logger.info as ReturnType<typeof vi.fn>).mock.calls[0] as [
      Record<string, unknown>,
    ]
    expect(ctx).toMatchObject({ stubName: 'enqueueNotification', stub_invoked: true })
  })

  it('ne fait aucun appel fetch réseau', async () => {
    await enqueueNotification({
      type: 'vie_paroisse',
      targetParoisses: [],
      title: 'T',
      body: 'B',
      url: '/',
    })
    expect(mockFetch).not.toHaveBeenCalled()
  })
})

describe('addToDigestQueue (stub)', () => {
  it("ne lance pas d'erreur", async () => {
    await expect(addToDigestQueue(mockAnnonce)).resolves.toBeUndefined()
  })

  it('appelle logger.info', async () => {
    await addToDigestQueue(mockAnnonce)
    expect(logger.info).toHaveBeenCalledOnce()
    const [ctx] = (logger.info as ReturnType<typeof vi.fn>).mock.calls[0] as [
      Record<string, unknown>,
    ]
    expect(ctx).toMatchObject({ stubName: 'addToDigestQueue', stub_invoked: true })
  })

  it('ne fait aucun appel fetch réseau', async () => {
    await addToDigestQueue(mockAnnonce)
    expect(mockFetch).not.toHaveBeenCalled()
  })

  it('fonctionne avec une paroisse résolue en objet', async () => {
    const annonceWithObj: Annonce = {
      ...mockAnnonce,
      paroisse: { id: 99, nom: 'Bethléem', slug: 'bethleem', updatedAt: '', createdAt: '' },
    }
    await expect(addToDigestQueue(annonceWithObj)).resolves.toBeUndefined()
  })
})

describe("Point d'entrée index.ts — barrel exports", () => {
  it('ré-exporte sendAnnonceNotification', async () => {
    const mod = await import('./index')
    expect(typeof mod.sendAnnonceNotification).toBe('function')
  })

  it('ré-exporte sendVieParoisseNotification', async () => {
    const mod = await import('./index')
    expect(typeof mod.sendVieParoisseNotification).toBe('function')
  })

  it('ré-exporte enqueueNotification', async () => {
    const mod = await import('./index')
    expect(typeof mod.enqueueNotification).toBe('function')
  })

  it('ré-exporte addToDigestQueue', async () => {
    const mod = await import('./index')
    expect(typeof mod.addToDigestQueue).toBe('function')
  })
})

describe("Contrat d'import — pas de SDK réseau dans les stubs", () => {
  it("web-push n'est pas importé", async () => {
    // Vérification statique : si ce test passe, web-push n'a pas été importé
    // (il n'est pas installé et lèverait une erreur d'import au chargement du module)
    const mod = await import('./notification-stub')
    expect(mod).toBeDefined()
  })

  it("resend n'est pas importé dans les stubs", async () => {
    const mod = await import('./notification-queue')
    expect(mod).toBeDefined()
  })
})

// ─── Tests d'intégration hooks ────────────────────────────────────────────────
// Vérifie que les hooks afterChange appellent bien les stubs au bon moment.
// Le logger est déjà mocké en haut du fichier — on vérifie via logger.info.
// CollectionAfterChangeHook sans paramètre de type donne doc:any — disable
// no-unsafe-assignment pour cette section uniquement.

import { notifyModerationWorkflow } from '@/hooks/notifyModerationWorkflow'
import { notifyVieParoissePublished } from '@/hooks/notifyVieParoissePublished'

type AnyHookCall = (args: {
  doc: Record<string, unknown>
  previousDoc: Record<string, unknown>
  req: { user: null }
  context: Record<string, never>
  collection: Record<string, never>
  operation: 'update'
}) => void

describe('notifyModerationWorkflow hook (afterChange Annonces)', () => {
  const callHook = notifyModerationWorkflow as unknown as AnyHookCall

  it('appelle sendAnnonceNotification quand statut passe de draft à published', async () => {
    vi.clearAllMocks()
    callHook({
      doc: { ...mockAnnonce, statut: 'published' },
      previousDoc: { ...mockAnnonce, statut: 'draft' },
      req: { user: null },
      context: {},
      collection: {},
      operation: 'update',
    })
    // Fire-and-forget : attendre la microtask
    await Promise.resolve()
    expect(logger.info).toHaveBeenCalledOnce()
    const [ctx] = (logger.info as ReturnType<typeof vi.fn>).mock.calls[0] as [
      Record<string, unknown>,
    ]
    expect(ctx).toMatchObject({ type: 'annonce_published', stub_invoked: true })
  })

  it('ne fait rien si statut reste draft', () => {
    vi.clearAllMocks()
    callHook({
      doc: { ...mockAnnonce, statut: 'draft' },
      previousDoc: { ...mockAnnonce, statut: 'draft' },
      req: { user: null },
      context: {},
      collection: {},
      operation: 'update',
    })
    expect(logger.info).not.toHaveBeenCalled()
  })

  it('ne fait rien si statut était déjà published (pas de double notification)', () => {
    vi.clearAllMocks()
    callHook({
      doc: { ...mockAnnonce, statut: 'published' },
      previousDoc: { ...mockAnnonce, statut: 'published' },
      req: { user: null },
      context: {},
      collection: {},
      operation: 'update',
    })
    expect(logger.info).not.toHaveBeenCalled()
  })
})

describe('notifyVieParoissePublished hook (afterChange VieParoisse)', () => {
  const callHook = notifyVieParoissePublished as unknown as AnyHookCall

  it('appelle sendVieParoisseNotification quand statut passe à published', async () => {
    vi.clearAllMocks()
    callHook({
      doc: { ...mockItem, statut: 'published' },
      previousDoc: { ...mockItem, statut: 'draft' },
      req: { user: null },
      context: {},
      collection: {},
      operation: 'update',
    })
    await Promise.resolve()
    expect(logger.info).toHaveBeenCalledOnce()
    const [ctx] = (logger.info as ReturnType<typeof vi.fn>).mock.calls[0] as [
      Record<string, unknown>,
    ]
    expect(ctx).toMatchObject({ type: 'vie_paroisse_published', stub_invoked: true })
  })

  it('ne fait rien si statut reste draft', () => {
    vi.clearAllMocks()
    callHook({
      doc: { ...mockItem, statut: 'draft' },
      previousDoc: { ...mockItem, statut: 'draft' },
      req: { user: null },
      context: {},
      collection: {},
      operation: 'update',
    })
    expect(logger.info).not.toHaveBeenCalled()
  })
})
