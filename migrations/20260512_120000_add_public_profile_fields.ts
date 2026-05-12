import { type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

/**
 * Ajoute les champs de profil public à la collection Utilisateurs.
 * Backfill : active publicProfile + génère slug pour les prêtres existants.
 */
export async function up({ payload }: MigrateUpArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    ALTER TABLE "utilisateurs"
      ADD COLUMN IF NOT EXISTS "public_profile" BOOLEAN DEFAULT false,
      ADD COLUMN IF NOT EXISTS "job_title" VARCHAR(80),
      ADD COLUMN IF NOT EXISTS "slug" VARCHAR,
      ADD COLUMN IF NOT EXISTS "ordre_affichage" INTEGER DEFAULT 100,
      ADD COLUMN IF NOT EXISTS "categorie_pastorale" VARCHAR,
      ADD COLUMN IF NOT EXISTS "bio_publique" VARCHAR,
      ADD COLUMN IF NOT EXISTS "date_ordination" TIMESTAMP(3) WITH TIME ZONE;

    CREATE UNIQUE INDEX IF NOT EXISTS "utilisateurs_slug_idx"
      ON "utilisateurs" USING btree ("slug")
      WHERE "slug" IS NOT NULL;
  `)

  // Backfill : tous les prêtres deviennent publics
  await payload.db.drizzle.execute(`
    UPDATE "utilisateurs"
    SET "public_profile" = true
    WHERE "role" = 'pretre';
  `)

  // Backfill : générer un slug pour chaque prêtre sans slug
  try {
    const { docs } = await payload.find({
      collection: 'utilisateurs',
      where: {
        and: [{ role: { equals: 'pretre' } }, { slug: { exists: false } }],
      },
      limit: 100,
      depth: 0,
    })

    for (const doc of docs) {
      const typed = doc as unknown as { nom?: unknown; id?: unknown }
      const nom = typed.nom
      if (typeof nom !== 'string') continue

      const base = nom
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s]/g, '')
        .replace(/\s+/g, '-')

      let slug = base
      let counter = 1
      const MAX = 20
      while (counter <= MAX) {
        const existing = await payload.find({
          collection: 'utilisateurs',
          where: { slug: { equals: slug } },
          limit: 1,
          depth: 0,
          overrideAccess: true,
        })
        if (existing.totalDocs === 0) break
        counter += 1
        slug = `${base}-${String(counter)}`
      }
      if (counter > MAX) {
        slug = `${base}-${Date.now().toString(36)}`
      }

      await payload.update({
        collection: 'utilisateurs',
        id: typed.id as number,
        data: { slug },
        overrideAccess: true,
      })
    }
  } catch (err) {
    payload.logger.warn(
      { err: err instanceof Error ? err.message : String(err) },
      'migration.backfill-slug.failed',
    )
  }
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    ALTER TABLE "utilisateurs"
      DROP COLUMN IF EXISTS "public_profile",
      DROP COLUMN IF EXISTS "job_title",
      DROP COLUMN IF EXISTS "slug",
      DROP COLUMN IF EXISTS "ordre_affichage",
      DROP COLUMN IF EXISTS "categorie_pastorale",
      DROP COLUMN IF EXISTS "bio_publique",
      DROP COLUMN IF EXISTS "date_ordination";

    DROP INDEX IF EXISTS "utilisateurs_slug_idx";
  `)
}
