import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Migration idempotente : la colonne / contrainte / index ont pu être créés
// par un dev-push concurrent (cf. story 1.6 qui ajoute la collection
// Paroisses référencée). On utilise donc IF [NOT] EXISTS partout.
export async function up({ db: _db, payload: _payload, req: _req }: MigrateUpArgs): Promise<void> {
  await _db.execute(sql`
    ALTER TABLE "medias" ADD COLUMN IF NOT EXISTS "paroisse_id" integer;
    DO $$ BEGIN
      ALTER TABLE "medias" ADD CONSTRAINT "medias_paroisse_id_paroisses_id_fk"
        FOREIGN KEY ("paroisse_id") REFERENCES "public"."paroisses"("id") ON DELETE set null ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;
    CREATE INDEX IF NOT EXISTS "medias_paroisse_idx" ON "medias" USING btree ("paroisse_id");
  `)
}

export async function down({
  db: _db,
  payload: _payload,
  req: _req,
}: MigrateDownArgs): Promise<void> {
  await _db.execute(sql`
    ALTER TABLE "medias" DROP CONSTRAINT IF EXISTS "medias_paroisse_id_paroisses_id_fk";
    DROP INDEX IF EXISTS "medias_paroisse_idx";
    ALTER TABLE "medias" DROP COLUMN IF EXISTS "paroisse_id";
  `)
}
