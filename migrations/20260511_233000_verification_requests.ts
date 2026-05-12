import { type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

export async function up({ payload }: MigrateUpArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    CREATE TABLE IF NOT EXISTS "verification_requests" (
      "id" SERIAL PRIMARY KEY,
      "user_id" INTEGER NOT NULL UNIQUE REFERENCES "utilisateurs"("id") ON DELETE CASCADE,
      "paroisse_frequentee_id" INTEGER NOT NULL REFERENCES "paroisses"("id") ON DELETE CASCADE,
      "nom_complet" VARCHAR(80) NOT NULL,
      "comment_on_me_connait" VARCHAR(300),
      "sources" JSONB,
      "status" VARCHAR(20) NOT NULL DEFAULT 'en_attente',
      "traite_par_id" INTEGER REFERENCES "utilisateurs"("id") ON DELETE SET NULL,
      "motif_refus" VARCHAR(500),
      "note_moderateur" VARCHAR(500),
      "created_at" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      "decided_at" TIMESTAMP WITH TIME ZONE,
      "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS "verification_requests_user_idx" ON "verification_requests"("user_id");
    CREATE INDEX IF NOT EXISTS "verification_requests_status_idx" ON "verification_requests"("status");
    CREATE INDEX IF NOT EXISTS "verification_requests_created_at_idx" ON "verification_requests"("created_at");
  `)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    DROP TABLE IF EXISTS "verification_requests";
  `)
}
