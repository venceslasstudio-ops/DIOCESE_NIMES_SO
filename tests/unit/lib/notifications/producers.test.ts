import { describe, expect, it } from 'vitest'
import { detect as detectAnnonces } from '@/lib/notifications/producers/annonces'
import { detect as detectHomelies } from '@/lib/notifications/producers/homelies'
import { detect as detectEvenements } from '@/lib/notifications/producers/evenements'
import { detect as detectMissions } from '@/lib/notifications/producers/missions'
import { detect as detectIntentions } from '@/lib/notifications/producers/intentions'
import { detect as detectVieParoisse } from '@/lib/notifications/producers/vie-paroisse'
import { detect as detectCommentaires } from '@/lib/notifications/producers/commentaires'
import { detect as detectMessages } from '@/lib/notifications/producers/messages'
import type { DispatchEvent } from '@/lib/notifications/dispatcher-types'

// ─── Helpers ───────────────────────────────────────────────────────────────

function makeAnnonce(overrides?: object) {
  return {
    id: 1,
    titre: 'Test',
    slug: 'test',
    statut: 'published',
    paroisse: { id: 1, slug: 'bethleem' },
    ...overrides,
  }
}

function makeHomelie(overrides?: object) {
  return {
    id: 2,
    titre: 'Homélie test',
    slug: 'homelie-test',
    paroisse: { id: 1, slug: 'bethleem' },
    ...overrides,
  }
}

function makeEvenement(overrides?: object) {
  return {
    id: 3,
    titre: 'Événement test',
    slug: 'ev-test',
    statut: 'published',
    dateDebut: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    paroisses: [{ id: 1, slug: 'bethleem' }],
    ...overrides,
  }
}

function makeMission(overrides?: object) {
  return {
    id: 4,
    titre: 'Mission test',
    slug: 'm-test',
    statut: 'ouverte',
    notifPushEnvoyee: false,
    paroisse: { id: 1, slug: 'bethleem' },
    ...overrides,
  }
}

function makeVieParoisse(overrides?: object) {
  return {
    id: 5,
    type: 'mariage' as const,
    statut: 'published',
    nomPrincipal: 'Alice Martin',
    paroisse: { id: 1, slug: 'bethleem' },
    consentementPublication: true,
    ...overrides,
  }
}

// ─── Annonces ──────────────────────────────────────────────────────────────

describe('producers/annonces', () => {
  it('retourne un intent lors de la transition draft→published', () => {
    const event: DispatchEvent = {
      collection: 'annonces',
      operation: 'update',
      doc: makeAnnonce(),
      previousDoc: makeAnnonce({ statut: 'draft' }),
    }
    const intent = detectAnnonces(event)
    expect(intent).not.toBeNull()
    expect(intent?.type).toBe('annonce')
    expect(intent?.channels.push).toBe(true)
    expect(intent?.channels.inApp).toBe(true)
    expect(intent?.groupKey).toContain('annonce-bethleem')
  })

  it('retourne null si déjà published', () => {
    const event: DispatchEvent = {
      collection: 'annonces',
      operation: 'update',
      doc: makeAnnonce(),
      previousDoc: makeAnnonce({ statut: 'published' }),
    }
    expect(detectAnnonces(event)).toBeNull()
  })

  it('retourne null si notifDispatchedAt déjà posé (idempotence)', () => {
    const event: DispatchEvent = {
      collection: 'annonces',
      operation: 'update',
      doc: makeAnnonce({ notifDispatchedAt: new Date().toISOString() }),
      previousDoc: makeAnnonce({ statut: 'draft' }),
    }
    expect(detectAnnonces(event)).toBeNull()
  })

  it('retourne null si mauvaise collection', () => {
    const event: DispatchEvent = {
      collection: 'homelies',
      operation: 'create',
      doc: {},
      previousDoc: {},
    }
    expect(detectAnnonces(event)).toBeNull()
  })

  it('retourne un intent si création directe en published (prêtre/super-admin)', () => {
    const event: DispatchEvent = { collection: 'annonces', operation: 'create', doc: makeAnnonce() }
    const intent = detectAnnonces(event)
    expect(intent).not.toBeNull()
    expect(intent?.type).toBe('annonce')
  })

  it('retourne null si création en draft', () => {
    const event: DispatchEvent = {
      collection: 'annonces',
      operation: 'create',
      doc: makeAnnonce({ statut: 'draft' }),
    }
    expect(detectAnnonces(event)).toBeNull()
  })
})

// ─── Homélies ──────────────────────────────────────────────────────────────

describe('producers/homelies', () => {
  it('retourne un intent à la création', () => {
    const event: DispatchEvent = { collection: 'homelies', operation: 'create', doc: makeHomelie() }
    const intent = detectHomelies(event)
    expect(intent).not.toBeNull()
    expect(intent?.type).toBe('homelie')
    expect(intent?.groupKey).toContain('homelie-bethleem')
  })

  it('retourne null si operation update', () => {
    const event: DispatchEvent = { collection: 'homelies', operation: 'update', doc: makeHomelie() }
    expect(detectHomelies(event)).toBeNull()
  })

  it('idempotence via notifDispatchedAt', () => {
    const event: DispatchEvent = {
      collection: 'homelies',
      operation: 'create',
      doc: makeHomelie({ notifDispatchedAt: new Date().toISOString() }),
    }
    expect(detectHomelies(event)).toBeNull()
  })
})

// ─── Événements ────────────────────────────────────────────────────────────

describe('producers/evenements', () => {
  it('retourne un intent pour un événement dans < 14j (emailDigest=true)', () => {
    const event: DispatchEvent = {
      collection: 'evenements',
      operation: 'update',
      doc: makeEvenement(),
      previousDoc: makeEvenement({ statut: 'draft' }),
    }
    const intent = detectEvenements(event)
    expect(intent).not.toBeNull()
    expect(intent?.channels.emailDigest).toBe(true)
  })

  it('emailDigest=false pour un événement > 14j', () => {
    const event: DispatchEvent = {
      collection: 'evenements',
      operation: 'update',
      doc: makeEvenement({
        dateDebut: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString(),
      }),
      previousDoc: makeEvenement({ statut: 'draft' }),
    }
    const intent = detectEvenements(event)
    expect(intent?.channels.emailDigest).toBe(false)
  })

  it('retourne null si aucune paroisse', () => {
    const event: DispatchEvent = {
      collection: 'evenements',
      operation: 'update',
      doc: makeEvenement({ paroisses: [] }),
      previousDoc: makeEvenement({ statut: 'draft' }),
    }
    expect(detectEvenements(event)).toBeNull()
  })

  it('retourne null si notifDispatchedAt déjà posé (idempotence)', () => {
    const event: DispatchEvent = {
      collection: 'evenements',
      operation: 'update',
      doc: makeEvenement({ notifDispatchedAt: new Date().toISOString() }),
      previousDoc: makeEvenement({ statut: 'draft' }),
    }
    expect(detectEvenements(event)).toBeNull()
  })
})

// ─── Missions ──────────────────────────────────────────────────────────────

describe('producers/missions', () => {
  it('retourne un intent à la première ouverture', () => {
    const event: DispatchEvent = {
      collection: 'missions',
      operation: 'update',
      doc: makeMission(),
      previousDoc: makeMission({ statut: 'pourvue' }),
    }
    const intent = detectMissions(event)
    expect(intent).not.toBeNull()
    expect(intent?.type).toBe('mission')
  })

  it('retourne null si notifPushEnvoyee=true (legacy idempotence)', () => {
    const event: DispatchEvent = {
      collection: 'missions',
      operation: 'update',
      doc: makeMission({ notifPushEnvoyee: true }),
      previousDoc: makeMission({ statut: 'pourvue' }),
    }
    expect(detectMissions(event)).toBeNull()
  })

  it('retourne null si statut déjà ouverte', () => {
    const event: DispatchEvent = {
      collection: 'missions',
      operation: 'update',
      doc: makeMission(),
      previousDoc: makeMission({ statut: 'ouverte' }),
    }
    expect(detectMissions(event)).toBeNull()
  })

  it('retourne null si notifDispatchedAt déjà posé (idempotence)', () => {
    const event: DispatchEvent = {
      collection: 'missions',
      operation: 'update',
      doc: makeMission({ notifDispatchedAt: new Date().toISOString() }),
      previousDoc: makeMission({ statut: 'pourvue' }),
    }
    expect(detectMissions(event)).toBeNull()
  })

  it("retourne un intent à la création directe en 'ouverte' (statut par défaut)", () => {
    const event: DispatchEvent = {
      collection: 'missions',
      operation: 'create',
      doc: makeMission(),
    }
    const intent = detectMissions(event)
    expect(intent).not.toBeNull()
    expect(intent?.title).toBe('Nouvelle mission de bénévolat')
    expect(intent?.url).toBe('/communaute/benevolat/m-test')
  })

  it("retourne null à la création avec statut 'pourvue'", () => {
    const event: DispatchEvent = {
      collection: 'missions',
      operation: 'create',
      doc: makeMission({ statut: 'pourvue' }),
    }
    expect(detectMissions(event)).toBeNull()
  })
})

// ─── Intentions (no-op car pas de paroisse) ────────────────────────────────

describe('producers/intentions', () => {
  it('retourne null (pas de champ paroisse sur IntentionsPriere)', () => {
    const event: DispatchEvent = {
      collection: 'intentions-priere',
      operation: 'update',
      doc: { id: 1, statut: 'approved' },
      previousDoc: { id: 1, statut: 'pending' },
    }
    expect(detectIntentions(event)).toBeNull()
  })

  it('retourne null si statut non-approved', () => {
    const event: DispatchEvent = {
      collection: 'intentions-priere',
      operation: 'update',
      doc: { id: 1, statut: 'rejected' },
      previousDoc: { id: 1, statut: 'pending' },
    }
    expect(detectIntentions(event)).toBeNull()
  })
})

// ─── Vie Paroisse ──────────────────────────────────────────────────────────

describe('producers/vie-paroisse', () => {
  it('retourne un intent lors de la publication', () => {
    const event: DispatchEvent = {
      collection: 'vie-paroisse',
      operation: 'update',
      doc: makeVieParoisse(),
      previousDoc: makeVieParoisse({ statut: 'draft' }),
    }
    const intent = detectVieParoisse(event)
    expect(intent).not.toBeNull()
    expect(intent?.type).toBe('vie-paroisse')
    expect(intent?.groupKey).toContain('vieparoisse-bethleem')
  })

  it('anonymise le nom si consentementPublication=false', () => {
    const event: DispatchEvent = {
      collection: 'vie-paroisse',
      operation: 'update',
      doc: makeVieParoisse({ consentementPublication: false }),
      previousDoc: makeVieParoisse({ statut: 'draft' }),
    }
    const intent = detectVieParoisse(event)
    // Le body doit contenir une initiale et un point
    expect(intent?.body).toMatch(/\.$/)
  })

  it('retourne null si notifDispatchedAt déjà posé (idempotence)', () => {
    const event: DispatchEvent = {
      collection: 'vie-paroisse',
      operation: 'update',
      doc: makeVieParoisse({ notifDispatchedAt: new Date().toISOString() }),
      previousDoc: makeVieParoisse({ statut: 'draft' }),
    }
    expect(detectVieParoisse(event)).toBeNull()
  })

  it('pointe vers la page publique /vie-paroisse avec titre « Vie de paroisse »', () => {
    const event: DispatchEvent = {
      collection: 'vie-paroisse',
      operation: 'update',
      doc: makeVieParoisse(),
      previousDoc: makeVieParoisse({ statut: 'draft' }),
    }
    const intent = detectVieParoisse(event)
    expect(intent?.title).toBe('Vie de paroisse')
    expect(intent?.url).toBe('/vie-paroisse')
    expect(intent?.body).toBe('Mariage — Alice Martin')
  })

  it('retourne un intent si création directe en published', () => {
    const event: DispatchEvent = {
      collection: 'vie-paroisse',
      operation: 'create',
      doc: makeVieParoisse(),
    }
    expect(detectVieParoisse(event)).not.toBeNull()
  })
})

// ─── Commentaires ──────────────────────────────────────────────────────────

describe('producers/commentaires', () => {
  it("retourne un intent in-app pour l'auteur parent", () => {
    const event: DispatchEvent = {
      collection: 'commentaires',
      operation: 'create',
      doc: {
        id: 10,
        auteurId: 2,
        parentAuteurId: 3,
        texte: 'Super !',
        parentType: 'annonce',
        parentId: 5,
      },
    }
    const intent = detectCommentaires(event)
    expect(intent).not.toBeNull()
    expect(intent?.channels.push).toBe(false)
    expect(intent?.channels.inApp).toBe(true)
    expect(intent?.targets).toMatchObject({ kind: 'specific-users', userIds: [3] })
  })

  it('retourne null si auteur=commenteur (auto-comment)', () => {
    const event: DispatchEvent = {
      collection: 'commentaires',
      operation: 'create',
      doc: {
        id: 10,
        auteurId: 3,
        parentAuteurId: 3,
        texte: 'Auto',
        parentType: 'annonce',
        parentId: 5,
      },
    }
    expect(detectCommentaires(event)).toBeNull()
  })

  it('retourne null si notifDispatchedAt déjà posé (idempotence)', () => {
    const event: DispatchEvent = {
      collection: 'commentaires',
      operation: 'create',
      doc: {
        id: 10,
        auteurId: 2,
        parentAuteurId: 3,
        texte: 'Super !',
        notifDispatchedAt: new Date().toISOString(),
      },
    }
    expect(detectCommentaires(event)).toBeNull()
  })
})

// ─── Messages privés ───────────────────────────────────────────────────────

describe('producers/messages', () => {
  it('retourne un intent push+inApp pour le destinataire', () => {
    const event: DispatchEvent = {
      collection: 'messages-prive',
      operation: 'create',
      doc: { id: 20, expediteurId: 1, destinataireId: 2, contenu: 'Bonjour', threadId: 'thread-1' },
    }
    const intent = detectMessages(event)
    expect(intent).not.toBeNull()
    expect(intent?.channels.push).toBe(true)
    expect(intent?.channels.inApp).toBe(true)
    expect(intent?.targets).toMatchObject({ kind: 'specific-users', userIds: [2] })
  })

  it('retourne null si pas de destinataire', () => {
    const event: DispatchEvent = {
      collection: 'messages-prive',
      operation: 'create',
      doc: { id: 20, expediteurId: 1 },
    }
    expect(detectMessages(event)).toBeNull()
  })

  it('retourne null si notifDispatchedAt déjà posé (idempotence)', () => {
    const event: DispatchEvent = {
      collection: 'messages-prive',
      operation: 'create',
      doc: {
        id: 20,
        expediteurId: 1,
        destinataireId: 2,
        notifDispatchedAt: new Date().toISOString(),
      },
    }
    expect(detectMessages(event)).toBeNull()
  })
})
