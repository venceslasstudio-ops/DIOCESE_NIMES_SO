/**
 * Seed placeholders pour les 4 paroisses "en cours d'enrichissement".
 *
 * Usage : `pnpm seed:placeholders`
 *
 * Upsert minimal : fiche paroisse + groupes + événements messes RRULE.
 * Aucune annonce, homélie, vie paroissiale, intention.
 */
import { getPayload } from 'payload'
import { loadYaml } from './lib/yaml-loader'
import { upsertBySlug, resolveParoisseId } from './lib/upsert'
import { markdownToLexical } from './lib/lexical-from-markdown'

const PARISHES = ['bethleem', 'caissargues', 'saint-pierre', 'saint-cesaire'] as const

interface PlaceholderParoisse {
  slug: string
  nom: string
  nomCourt?: string
  adresse?: string
  telephone?: string
  email?: string
  horairesMessesEte?: Record<string, unknown>
  horairesMessesHiver?: Record<string, unknown>
  description?: string
  statutEnrichissement?: string
  coordonneesGps?: { lat: number; lng: number }
  couleur?: string
  ordreAffichage?: number
  couleurLiturgiqueIfPrincipale?: boolean
}

interface PlaceholderGroupe {
  slug: string
  nom: string
  description?: string
  categorieGroupe: string
  responsable?: { nom: string; email?: string | null }
  paroisseSlug: string
  actif?: boolean
  statut?: string
}

interface PlaceholderEvent {
  slug: string
  titre: string
  categorie: string
  paroisseSlug: string
  dateDebut: string
  rrule?: string
  lieu?: string
  publie: boolean
}

export async function seedPlaceholderParoisse(
  payload: ReturnType<typeof getPayload> extends Promise<infer T> ? T : never,
  slug: string,
  force = false,
) {
  const data = loadYaml<PlaceholderParoisse>(`docs/seed-data/${slug}/paroisse.yaml`)

  const result = await upsertBySlug(
    payload,
    'paroisses',
    data.slug,
    {
      nom: data.nom,
      nomCourt: data.nomCourt,
      adresse: data.adresse,
      telephone: data.telephone,
      email: data.email,
      horairesEte: data.horairesMessesEte,
      horairesHiver: data.horairesMessesHiver,
      description: data.description ? markdownToLexical(data.description) : undefined,
      statutEnrichissement: (data.statutEnrichissement ?? 'en-cours') as never,
      coordonneesGps: data.coordonneesGps,
      couleur: data.couleur,
      ordreAffichage: data.ordreAffichage,
      couleurLiturgiqueIfPrincipale: data.couleurLiturgiqueIfPrincipale,
    },
    force,
  )

  payload.logger.info(`[seed] placeholder paroisse : ${slug} → ${result.operation}`)
  return result
}

export async function seedPlaceholderGroupes(
  payload: ReturnType<typeof getPayload> extends Promise<infer T> ? T : never,
  slug: string,
  force = false,
) {
  // Groupes communs par défaut pour chaque paroisse placeholder
  const paroisseId = await resolveParoisseId(payload, slug)
  if (!paroisseId) {
    payload.logger.warn(`[seed] placeholder groupes : paroisse ${slug} non trouvée, skip`)
    return []
  }

  const groupes: PlaceholderGroupe[] = [
    {
      slug: `catechisme-${slug}`,
      nom: 'Catéchisme enfants',
      description: 'Catéchèse hebdomadaire pour les enfants du primaire.',
      categorieGroupe: 'catechese',
      paroisseSlug: slug,
      actif: true,
      statut: 'published',
    },
    {
      slug: `equipe-liturgique-${slug}`,
      nom: 'Équipe liturgique',
      description: 'Préparation des célébrations et animation liturgique.',
      categorieGroupe: 'liturgie',
      paroisseSlug: slug,
      actif: true,
      statut: 'published',
    },
    {
      slug: `equipe-accueil-${slug}`,
      nom: "Équipe d'accueil",
      description: 'Accueil des fidèles lors des célébrations.',
      categorieGroupe: 'service',
      paroisseSlug: slug,
      actif: true,
      statut: 'published',
    },
  ]

  const results = []
  for (const g of groupes) {
    const r = await upsertBySlug(
      payload,
      'groupes',
      g.slug,
      {
        nom: g.nom,
        description: g.description ? markdownToLexical(g.description) : undefined,
        paroisse: paroisseId,
        categorieGroupe: g.categorieGroupe as never,
        responsable: { nom: 'Contacter la paroisse' },
        actif: g.actif,
        statut: (g.statut ?? 'published') as never,
      },
      force,
    )
    results.push(r)
  }

  payload.logger.info(
    `[seed] placeholder groupes ${slug} : ${results.filter((r) => r.operation === 'created').length} créés`,
  )
  return results
}

export async function seedPlaceholderEvenements(
  payload: ReturnType<typeof getPayload> extends Promise<infer T> ? T : never,
  slug: string,
  force = false,
) {
  const paroisseId = await resolveParoisseId(payload, slug)
  if (!paroisseId) {
    payload.logger.warn(`[seed] placeholder evenements : paroisse ${slug} non trouvée, skip`)
    return []
  }

  const events: PlaceholderEvent[] = [
    {
      slug: `messe-dimanche-${slug}`,
      titre: 'Messe dominicale',
      categorie: 'messe',
      paroisseSlug: slug,
      dateDebut: '2026-05-18T10:00:00+02:00',
      rrule: 'FREQ=WEEKLY;BYDAY=SU;UNTIL=20260830T235959Z',
      lieu: `Église ${slug}`,
      publie: true,
    },
    {
      slug: `messe-semaine-${slug}`,
      titre: 'Messe en semaine',
      categorie: 'messe',
      paroisseSlug: slug,
      dateDebut: '2026-05-19T18:30:00+02:00',
      rrule: 'FREQ=WEEKLY;BYDAY=WE;UNTIL=20260830T235959Z',
      lieu: `Église ${slug}`,
      publie: true,
    },
  ]

  const results = []
  for (const e of events) {
    const r = await upsertBySlug(
      payload,
      'evenements',
      e.slug,
      {
        titre: e.titre,
        dateDebut: e.dateDebut,
        rrule: e.rrule,
        paroisses: [paroisseId],
        lieu: e.lieu,
        categorie: e.categorie as never,
        statut: (e.publie ? 'published' : 'draft') as never,
      },
      force,
    )
    results.push(r)
  }

  payload.logger.info(
    `[seed] placeholder evenements ${slug} : ${results.filter((r) => r.operation === 'created').length} créés`,
  )
  return results
}

async function main() {
  if (process.env.NODE_ENV === 'production' && !process.env.SEED_FORCE_PRODUCTION) {
    throw new Error(
      'Seed placeholders refusé en production. Positionner SEED_FORCE_PRODUCTION=true pour forcer.',
    )
  }

  const force = process.argv.includes('--force')
  const startedAt = Date.now()

  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  const config = (await import('../payload.config')).default
  const payload = await getPayload({ config })

  try {
    payload.logger.info({ startedAt: new Date(startedAt).toISOString() }, 'seed.placeholders.start')

    for (const slug of PARISHES) {
      await seedPlaceholderParoisse(payload, slug, force)
      await seedPlaceholderGroupes(payload, slug, force)
      await seedPlaceholderEvenements(payload, slug, force)
    }

    const durationMs = Date.now() - startedAt
    payload.logger.info(
      { durationMs, summary: 'Placeholders seed completed' },
      'seed.placeholders.completed',
    )
  } finally {
    interface DestroyableAdapter {
      destroy?: () => Promise<void> | void
    }
    const adapter = payload.db as unknown as DestroyableAdapter
    if (typeof adapter.destroy === 'function') await adapter.destroy()
  }
}

main()
  .then(() => process.exit(0))
  .catch((err: unknown) => {
    console.error('❌ Échec du seed placeholders :', err)
    process.exit(1)
  })
