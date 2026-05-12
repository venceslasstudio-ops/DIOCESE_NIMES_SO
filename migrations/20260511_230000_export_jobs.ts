import { type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

export async function up({ payload }: MigrateUpArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    CREATE TABLE IF NOT EXISTS "export_jobs" (
      "id" SERIAL PRIMARY KEY,
      "user_id" INTEGER NOT NULL REFERENCES "utilisateurs"("id") ON DELETE CASCADE,
      "status" VARCHAR(50) NOT NULL DEFAULT 'queued',
      "storage_key" VARCHAR(500),
      "download_url" VARCHAR(1000),
      "size_bytes" INTEGER,
      "created_at" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      "completed_at" TIMESTAMP WITH TIME ZONE,
      "expires_at" TIMESTAMP WITH TIME ZONE,
      "error_message" VARCHAR(500),
      "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS "export_jobs_user_idx" ON "export_jobs"("user_id");
    CREATE INDEX IF NOT EXISTS "export_jobs_status_idx" ON "export_jobs"("status");
    CREATE INDEX IF NOT EXISTS "export_jobs_created_at_idx" ON "export_jobs"("created_at");
  `)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    DROP TABLE IF EXISTS "export_jobs";
  `)
}
