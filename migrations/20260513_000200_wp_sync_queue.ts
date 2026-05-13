import { type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

export async function up({ payload }: MigrateUpArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    CREATE TABLE IF NOT EXISTS "wp_sync_queue" (
      "id" SERIAL PRIMARY KEY,
      "source_collection" VARCHAR NOT NULL,
      "source_doc_id" VARCHAR NOT NULL,
      "attempt_number" INTEGER NOT NULL DEFAULT 1,
      "status" VARCHAR NOT NULL,
      "http_status" INTEGER,
      "request_payload" JSONB,
      "response_payload" JSONB,
      "error_message" VARCHAR,
      "duration_ms" INTEGER NOT NULL DEFAULT 0,
      "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      "created_at" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS "wp_sync_queue_source_idx"
      ON "wp_sync_queue"("source_collection", "source_doc_id");
    CREATE INDEX IF NOT EXISTS "wp_sync_queue_status_idx"
      ON "wp_sync_queue"("status");
    CREATE INDEX IF NOT EXISTS "wp_sync_queue_created_at_idx"
      ON "wp_sync_queue"("created_at");
  `)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    DROP TABLE IF EXISTS "wp_sync_queue" CASCADE;
  `)
}
