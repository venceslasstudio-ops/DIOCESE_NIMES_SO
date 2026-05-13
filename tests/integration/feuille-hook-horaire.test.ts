/**
 * Story 8.2 — Hook afterChange sur Paroisses déclenche régénération horaire
 *
 * Vérifie que le hook :
 * - détecte les changements sur les champs horaires pertinents
 * - enqueue la régénération pour la semaine courante ET suivante
 * - ignore les changements sur des champs non-horaires
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
}))

vi.mock('@/lib/feuille-paroissiale/enqueue-regeneration', () => ({
  enqueueFeuilleRegeneration: vi.fn(),
  getWeekStartFromDate: vi.fn((d: Date) => {
    const day = d.getDay()
    const diff = d.getDate() - day + (day === 0 ? -6 : 1)
    const monday = new Date(d)
    monday.setDate(diff)
    monday.setHours(0, 0, 0, 0)
    return monday
  }),
}))

import { feuilleHookParoisses } from '@/hooks/feuille/paroisses-after-change'
import { enqueueFeuilleRegeneration } from '@/lib/feuille-paroissiale/enqueue-regeneration'

function callHook(doc: unknown, previousDoc: unknown) {
  return feuilleHookParoisses({
    doc,
    previousDoc,
    req: {} as never,
    operation: 'update',
    collection: {} as never,
    data: {} as never,
    context: {},
  })
}

describe('feuilleHookParoisses', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('enqueue 2 régénérations (semaine courante + suivante) quand horairesHiver change', async () => {
    const previousDoc = {
      id: 1,
      slug: 'bethleem',
      horairesHiver: { semaine: [{ jour: 'mardi', heure: '18h' }] },
    }
    const doc = {
      id: 1,
      slug: 'bethleem',
      horairesHiver: { semaine: [{ jour: 'mardi', heure: '18h30' }] },
    }

    callHook(doc, previousDoc)

    await new Promise((r) => setTimeout(r, 50))

    expect(enqueueFeuilleRegeneration).toHaveBeenCalledTimes(2)
    const calls = vi.mocked(enqueueFeuilleRegeneration).mock.calls
    expect(calls[0]![0].paroisseSlug).toBe('bethleem')
    expect(calls[0]![0].source).toBe('horaire')
    expect(calls[1]![0].paroisseSlug).toBe('bethleem')
    expect(calls[1]![0].source).toBe('horaire')

    // Les deux semaines doivent être différentes (une semaine d'écart)
    const week1 = calls[0]![0].weekStart
    const week2 = calls[1]![0].weekStart
    const diffMs = Math.abs(week2.getTime() - week1.getTime())
    expect(diffMs).toBe(7 * 24 * 60 * 60 * 1000)
  })

  it('enqueue quand horairesEte change', async () => {
    const previousDoc = {
      id: 2,
      slug: 'caissargues',
      horairesEte: { semaine: [{ jour: 'samedi', heure: '18h' }] },
    }
    const doc = {
      id: 2,
      slug: 'caissargues',
      horairesEte: { semaine: [{ jour: 'samedi', heure: '19h' }] },
    }

    callHook(doc, previousDoc)

    await new Promise((r) => setTimeout(r, 50))

    expect(enqueueFeuilleRegeneration).toHaveBeenCalledTimes(2)
  })

  it('enqueue quand horairesActifs change (été→hiver)', async () => {
    const previousDoc = { id: 3, slug: 'saint-pierre', horairesActifs: 'ete' }
    const doc = { id: 3, slug: 'saint-pierre', horairesActifs: 'hiver' }

    callHook(doc, previousDoc)

    await new Promise((r) => setTimeout(r, 50))

    expect(enqueueFeuilleRegeneration).toHaveBeenCalledTimes(2)
  })

  it('enqueue quand confession change', async () => {
    const previousDoc = { id: 4, slug: 'saint-cesaire', confession: 'Samedi 17h' }
    const doc = { id: 4, slug: 'saint-cesaire', confession: 'Samedi 16h' }

    callHook(doc, previousDoc)

    await new Promise((r) => setTimeout(r, 50))

    expect(enqueueFeuilleRegeneration).toHaveBeenCalledTimes(2)
  })

  it('ne fait rien quand aucun champ horaire ne change', async () => {
    const doc = {
      id: 5,
      slug: 'notre-dame-des-enfants',
      nom: 'Notre-Dame des Enfants',
      horairesHiver: { semaine: [{ jour: 'dimanche', heure: '10h' }] },
    }
    const previousDoc = {
      id: 5,
      slug: 'notre-dame-des-enfants',
      nom: 'Notre-Dame (ancien nom)',
      horairesHiver: { semaine: [{ jour: 'dimanche', heure: '10h' }] },
    }

    callHook(doc, previousDoc)

    await new Promise((r) => setTimeout(r, 50))

    expect(enqueueFeuilleRegeneration).not.toHaveBeenCalled()
  })

  it('ne fait rien si pas de slug sur le doc', async () => {
    const doc = { id: 6, nom: 'Paroisse sans slug' }
    const previousDoc = { id: 6, nom: 'Paroisse sans slug (avant)' }

    callHook(doc, previousDoc)

    await new Promise((r) => setTimeout(r, 50))

    expect(enqueueFeuilleRegeneration).not.toHaveBeenCalled()
  })

  it('enqueue avec triggerDocId = id du doc', async () => {
    const doc = { id: 42, slug: 'bethleem', adoration: 'Jeudi 20h30' }
    const previousDoc = { id: 42, slug: 'bethleem', adoration: 'Jeudi 19h' }

    callHook(doc, previousDoc)

    await new Promise((r) => setTimeout(r, 50))

    expect(enqueueFeuilleRegeneration).toHaveBeenCalledTimes(2)
    const call = vi.mocked(enqueueFeuilleRegeneration).mock.calls[0]![0]
    expect(call.triggerDocId).toBe('42')
  })
})
