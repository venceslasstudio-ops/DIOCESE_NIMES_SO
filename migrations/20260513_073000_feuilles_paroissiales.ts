import { type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

export async function up({ payload }: MigrateUpArgs): Promise<void> {
  const db = payload.db as unknown as { execute: (query: string) => Promise<unknown> }

  await db.execute(`
    CREATE TABLE IF NOT EXISTS public.feuilles_paroissiales (
      id SERIAL PRIMARY KEY NOT NULL,
      paroisse_id INTEGER NOT NULL,
      week_start TIMESTAMP(3) WITH TIME ZONE NOT NULL,
      week_iso_label VARCHAR NOT NULL,
      storage_key VARCHAR NOT NULL,
      content_hash VARCHAR NOT NULL,
      byte_size INTEGER NOT NULL,
      generated_at TIMESTAMP(3) WITH TIME ZONE NOT NULL,
      generation_duration_ms INTEGER NOT NULL,
      sections JSONB,
      trigger_source VARCHAR NOT NULL,
      trigger_doc_id VARCHAR,
      version INTEGER NOT NULL DEFAULT 1,
      updated_at TIMESTAMP(3) WITH TIME ZONE DEFAULT NOW() NOT NULL,
      created_at TIMESTAMP(3) WITH TIME ZONE DEFAULT NOW() NOT NULL
    );
  `)

  await db.execute(`
    CREATE INDEX IF NOT EXISTS feuilles_paroissiales_paroisse_id_idx
    ON public.feuilles_paroissiales (paroisse_id);
  `)

  await db.execute(`
    CREATE INDEX IF NOT EXISTS feuilles_paroissiales_week_start_idx
    ON public.feuilles_paroissiales (week_start);
  `)

  await db.execute(`
    CREATE UNIQUE INDEX IF NOT EXISTS feuilles_paroissiales_paroisse_week_idx
    ON public.feuilles_paroissiales (paroisse_id, week_iso_label);
  `)

  await db.execute(`
    ALTER TABLE public.feuilles_paroissiales
    ADD CONSTRAINT feuilles_paroissiales_paroisse_id_fk
    FOREIGN KEY (paroisse_id) REFERENCES public.paroisses(id)
    ON DELETE CASCADE ON UPDATE NO ACTION;
  `)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  const db = payload.db as unknown as { execute: (query: string) => Promise<unknown> }

  await db.execute(`
    DROP TABLE IF EXISTS public.feuilles_paroissiales CASCADE;
  `)
}
