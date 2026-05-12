/**
 * Seed dev — 10 membres d'équipe fictifs pour le trombinoscope.
 *
 * Usage : `pnpm seed:equipe-dev`
 *
 * Idempotent : ne crée que si moins de 10 profils publics existent.
 * Refusé en production (sauf SEED_FORCE_PRODUCTION=true).
 *
 * Les photos utilisent les avatars saints (story 6.2) pour éviter
 * la dépendance à Supabase Storage en dev local.
 */
import { getPayload } from 'payload'

interface DestroyableAdapter {
  destroy?: () => Promise<void> | void
}

const FAKE_MEMBERS = [
  {
    nom: 'Père Antoine Martin',
    email: 'seed.pere.antoine@nimes-sud.local',
    jobTitle: 'Curé de Bethléem',
    categoriePastorale: 'pretre' as const,
    role: 'pretre' as const,
    paroisseSlug: 'bethleem',
    ordreAffichage: 1,
    photoSaintSlug: 'saint-pierre',
  },
  {
    nom: 'Sœur Marie-Claire Dubois',
    email: 'seed.soeur.mc@nimes-sud.local',
    jobTitle: 'Religieuse hospitalière',
    categoriePastorale: 'religieux' as const,
    role: 'pretre' as const,
    paroisseSlug: 'notre-dame-des-enfants',
    ordreAffichage: 2,
    photoSaintSlug: 'sainte-therese-de-lisieux',
  },
  {
    nom: 'Diacre Jean Lefevre',
    email: 'seed.diacre.jean@nimes-sud.local',
    jobTitle: 'Diacre permanent — Caissargues',
    categoriePastorale: 'diacre' as const,
    role: 'pretre' as const,
    paroisseSlug: 'caissargues',
    ordreAffichage: 3,
    photoSaintSlug: 'saint-etienne',
  },
  {
    nom: 'Pierre Garnier',
    email: 'seed.pierre.garnier@nimes-sud.local',
    jobTitle: 'Responsable EAP Bethléem',
    categoriePastorale: 'eap' as const,
    role: 'contributeur' as const,
    paroisseSlug: 'bethleem',
    ordreAffichage: 10,
    photoSaintSlug: 'saint-joseph',
  },
  {
    nom: 'Anne Roussel',
    email: 'seed.anne.roussel@nimes-sud.local',
    jobTitle: 'Animatrice jeunesse Saint-Pierre',
    categoriePastorale: 'laic' as const,
    role: 'utilisateur-verifie' as const,
    paroisseSlug: 'saint-pierre',
    ordreAffichage: 20,
    photoSaintSlug: 'sainte-catherine-de-sienne',
  },
  {
    nom: 'Père Thomas Blanc',
    email: 'seed.pere.thomas@nimes-sud.local',
    jobTitle: 'Vicaire Saint-Césaire',
    categoriePastorale: 'pretre' as const,
    role: 'pretre' as const,
    paroisseSlug: 'saint-cesaire',
    ordreAffichage: 1,
    photoSaintSlug: 'saint-augustin',
  },
  {
    nom: 'Sophie Moreau',
    email: 'seed.sophie.moreau@nimes-sud.local',
    jobTitle: 'Catéchiste transversale',
    categoriePastorale: 'eap' as const,
    role: 'contributeur' as const,
    paroisseSlug: null,
    ordreAffichage: 50,
    photoSaintSlug: 'sainte-marie-madeleine',
  },
  {
    nom: 'Luc Durand',
    email: 'seed.luc.durand@nimes-sud.local',
    jobTitle: 'Accueil et solidarité NDE',
    categoriePastorale: 'laic' as const,
    role: 'utilisateur-verifie' as const,
    paroisseSlug: 'notre-dame-des-enfants',
    ordreAffichage: 25,
    photoSaintSlug: 'saint-francois-dassise',
  },
  {
    nom: 'Père François Petit',
    email: 'seed.pere.francois@nimes-sud.local',
    jobTitle: 'Curé de Saint-Pierre',
    categoriePastorale: 'pretre' as const,
    role: 'pretre' as const,
    paroisseSlug: 'saint-pierre',
    ordreAffichage: 1,
    photoSaintSlug: 'saint-paul',
  },
  {
    nom: 'Marie Lemoine',
    email: 'seed.marie.lemoine@nimes-sud.local',
    jobTitle: 'Responsable liturgie Caissargues',
    categoriePastorale: 'eap' as const,
    role: 'contributeur' as const,
    paroisseSlug: 'caissargues',
    ordreAffichage: 15,
    photoSaintSlug: 'sainte-cecile',
  },
]

async function main() {
  if (process.env.NODE_ENV === 'production' && !process.env.SEED_FORCE_PRODUCTION) {
    console.log('⚠️ Seed équipe-dev refusé en production. Ne rien faire.')
    return
  }

  const config = (await import('../payload.config')).default
  const payload = await getPayload({ config })

  try {
    const existing = await payload.find({
      collection: 'utilisateurs',
      where: { publicProfile: { equals: true } },
      limit: 0,
      overrideAccess: true,
    })

    if (existing.totalDocs >= 10) {
      payload.logger.info(
        `✓ ${String(existing.totalDocs)} profils publics existent déjà — skip seed équipe-dev.`,
      )
      return
    }

    const paroisses = await payload.find({
      collection: 'paroisses',
      limit: 50,
      overrideAccess: true,
    })

    const paroisseIdBySlug = new Map<string, number>()
    for (const p of paroisses.docs) {
      const doc = p as unknown as Record<string, unknown>
      const slug = doc.slug as string
      const id = doc.id as number
      if (slug) paroisseIdBySlug.set(slug, id)
    }

    for (const m of FAKE_MEMBERS) {
      const existingUser = await payload.find({
        collection: 'utilisateurs',
        where: { email: { equals: m.email } },
        limit: 1,
        overrideAccess: true,
      })

      if (existingUser.docs[0]) {
        payload.logger.info(`✓ Utilisateur "${m.nom}" déjà présent — skip.`)
        continue
      }

      const paroisseId = m.paroisseSlug ? paroisseIdBySlug.get(m.paroisseSlug) : null

      const isContributeur = m.role === 'contributeur'
      await payload.create({
        collection: 'utilisateurs',
        data: {
          supabase_uid: crypto.randomUUID(),
          email: m.email,
          nom: m.nom,
          role: m.role,
          publicProfile: true,
          jobTitle: m.jobTitle,
          categoriePastorale: m.categoriePastorale,
          ordreAffichage: m.ordreAffichage,
          paroisse: paroisseId,
          ...(isContributeur && paroisseId ? { paroissesContrib: [paroisseId] } : {}),
          photoSaintSlug: m.photoSaintSlug,
          bio: `Biographie seed de ${m.nom}.`,
          verifie: true,
        },
        overrideAccess: true,
      })

      payload.logger.info(`✓ Utilisateur "${m.nom}" créé.`)
    }

    payload.logger.info('✓ Seed équipe-dev terminé.')
  } finally {
    const adapter = payload.db as unknown as DestroyableAdapter
    if (typeof adapter.destroy === 'function') await adapter.destroy()
  }
}

main()
  .then(() => process.exit(0))
  .catch((err: unknown) => {
    console.error('❌ Échec du seed équipe-dev :', err)
    process.exit(1)
  })
