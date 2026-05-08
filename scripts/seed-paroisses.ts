/**
 * Seed des 5 paroisses du pôle Nîmes Sud-Ouest (idempotent).
 *
 * Usage : `pnpm seed:paroisses`
 *
 * Met aussi à jour `Settings.defaultParish` → bethleem.
 *
 * NOTE GPS : les coordonnées seedées sont approximatives (à raffiner —
 * cf. deferred-work.md story 1.6). Le seed les pose seulement si la
 * paroisse n'existe pas encore ; un super-admin ajustera ensuite via
 * l'admin Payload.
 */
import { getPayload } from 'payload'

interface DestroyableAdapter {
  destroy?: () => Promise<void> | void
}

interface ParoisseSeed {
  slug: string
  nom: string
  adresse?: string
  telephone?: string
  email?: string
  couleur: string
  horairesEte: Record<string, unknown>
  horairesHiver: Record<string, unknown>
  horairesActifs: 'ete' | 'hiver'
  coordonneesGps: { lat: number; lng: number }
  ordreAffichage: number
  couleurLiturgiqueIfPrincipale?: boolean
}

const PAROISSES: ParoisseSeed[] = [
  {
    slug: 'bethleem',
    nom: 'Bethléem',
    couleur: '#7A9E7E',
    horairesEte: {
      samedi: '18:00',
      dimanche: null,
      semaine: [{ jour: 'mercredi', heure: '18:00' }],
    },
    horairesHiver: {
      samedi: '18:30',
      dimanche: null,
      semaine: [{ jour: 'mercredi', heure: '18:00' }],
    },
    horairesActifs: 'hiver',
    coordonneesGps: { lat: 43.8267, lng: 4.3526 },
    ordreAffichage: 1,
    couleurLiturgiqueIfPrincipale: true,
  },
  {
    slug: 'notre-dame-des-enfants',
    nom: 'Notre-Dame des Enfants',
    couleur: '#79A9A0',
    horairesEte: {
      samedi: null,
      dimanche: '10:00',
      semaine: [{ jour: 'vendredi', heure: '18:30' }],
    },
    horairesHiver: {
      samedi: null,
      dimanche: '10:00',
      semaine: [{ jour: 'vendredi', heure: '18:30' }],
    },
    horairesActifs: 'hiver',
    coordonneesGps: { lat: 43.8345, lng: 4.347 },
    ordreAffichage: 2,
  },
  {
    slug: 'caissargues',
    nom: 'Caissargues',
    couleur: '#A09D7E',
    horairesEte: { samedi: null, dimanche: '11:00', semaine: [{ jour: 'jeudi', heure: '18:00' }] },
    horairesHiver: {
      samedi: null,
      dimanche: '11:00',
      semaine: [{ jour: 'jeudi', heure: '18:00' }],
    },
    horairesActifs: 'hiver',
    coordonneesGps: { lat: 43.7997, lng: 4.37 },
    ordreAffichage: 3,
  },
  {
    slug: 'saint-pierre',
    nom: 'Saint-Pierre',
    couleur: '#7E7AA0',
    horairesEte: { samedi: null, dimanche: '10:00', semaine: [] },
    horairesHiver: { samedi: null, dimanche: '10:00', semaine: [] },
    horairesActifs: 'hiver',
    coordonneesGps: { lat: 43.839, lng: 4.3618 },
    ordreAffichage: 4,
  },
  {
    slug: 'saint-cesaire',
    nom: 'Saint-Césaire',
    couleur: '#A07E7E',
    horairesEte: { samedi: '18:00', dimanche: null, semaine: [] },
    horairesHiver: { samedi: '18:30', dimanche: null, semaine: [] },
    horairesActifs: 'hiver',
    coordonneesGps: { lat: 43.8266, lng: 4.305 },
    ordreAffichage: 5,
  },
]

async function main() {
  if (process.env.NODE_ENV === 'production' && !process.env.SEED_FORCE_PRODUCTION) {
    throw new Error(
      'Seed paroisses refusé en production. Positionner SEED_FORCE_PRODUCTION=true pour forcer.',
    )
  }

  const config = (await import('../payload.config')).default
  const payload = await getPayload({ config })

  try {
    let bethleemId: string | number | null = null

    for (const p of PAROISSES) {
      const existing = await payload.find({
        collection: 'paroisses',
        where: { slug: { equals: p.slug } },
        limit: 1,
        overrideAccess: true,
      })
      if (existing.docs[0]) {
        payload.logger.info(`✓ Paroisse "${p.slug}" déjà présente — skip create.`)
        if (p.slug === 'bethleem') bethleemId = existing.docs[0].id
        continue
      }

      const created = await payload.create({
        collection: 'paroisses',
        data: {
          slug: p.slug,
          nom: p.nom,
          adresse: p.adresse,
          telephone: p.telephone,
          email: p.email,
          couleur: p.couleur,
          horairesEte: p.horairesEte,
          horairesHiver: p.horairesHiver,
          horairesActifs: p.horairesActifs,
          coordonneesGps: p.coordonneesGps,
          ordreAffichage: p.ordreAffichage,
          couleurLiturgiqueIfPrincipale: p.couleurLiturgiqueIfPrincipale ?? false,
        },
        overrideAccess: true,
      })
      payload.logger.info(`✓ Paroisse "${p.slug}" créée (id: ${String(created.id)}).`)
      if (p.slug === 'bethleem') bethleemId = created.id
    }

    if (bethleemId !== null) {
      await payload.updateGlobal({
        slug: 'settings',
        data: { defaultParish: bethleemId },
        overrideAccess: true,
      })
      payload.logger.info(`✓ Settings.defaultParish → bethleem (id: ${String(bethleemId)}).`)
    } else {
      payload.logger.warn('⚠ Bethléem non résolu — Settings.defaultParish inchangé.')
    }

    payload.logger.info('✓ Seed paroisses terminé.')
  } finally {
    const adapter = payload.db as unknown as DestroyableAdapter
    if (typeof adapter.destroy === 'function') await adapter.destroy()
  }
}

main()
  .then(() => process.exit(0))
  .catch((err: unknown) => {
    console.error('❌ Échec du seed paroisses :', err)
    process.exit(1)
  })
