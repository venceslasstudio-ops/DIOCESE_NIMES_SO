import { type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

export async function up({ payload }: MigrateUpArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    CREATE TABLE IF NOT EXISTS public.campagnes_donations_cache (
      id SERIAL PRIMARY KEY NOT NULL,
      external_id VARCHAR NOT NULL,
      titre VARCHAR NOT NULL,
      slug VARCHAR NOT NULL,
      resume VARCHAR(280) NOT NULL,
      image_url VARCHAR,
      url_officielle VARCHAR NOT NULL,
      montant_cible DOUBLE PRECISION,
      montant_collecte DOUBLE PRECISION,
      date_debut TIMESTAMP(3) WITH TIME ZONE,
      date_fin TIMESTAMP(3) WITH TIME ZONE,
      categorie VARCHAR NOT NULL DEFAULT 'autre',
      priorite INTEGER NOT NULL DEFAULT 0,
      statut VARCHAR NOT NULL DEFAULT 'active',
      last_fetched_at TIMESTAMP(3) WITH TIME ZONE NOT NULL,
      source_mode VARCHAR NOT NULL DEFAULT 'api',
      raw_snapshot JSONB,
      updated_at TIMESTAMP(3) WITH TIME ZONE DEFAULT NOW() NOT NULL,
      created_at TIMESTAMP(3) WITH TIME ZONE DEFAULT NOW() NOT NULL
    );
  `)

  await payload.db.drizzle.execute(`
    CREATE UNIQUE INDEX IF NOT EXISTS campagnes_donations_cache_external_id_idx
    ON public.campagnes_donations_cache (external_id);
  `)

  await payload.db.drizzle.execute(`
    CREATE UNIQUE INDEX IF NOT EXISTS campagnes_donations_cache_slug_idx
    ON public.campagnes_donations_cache (slug);
  `)

  await payload.db.drizzle.execute(`
    CREATE INDEX IF NOT EXISTS campagnes_donations_cache_statut_priorite_idx
    ON public.campagnes_donations_cache (statut, priorite);
  `)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    DROP TABLE IF EXISTS public.campagnes_donations_cache CASCADE;
  `)
}
