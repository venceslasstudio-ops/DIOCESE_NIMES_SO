import { type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

export async function up({ payload }: MigrateUpArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    CREATE TABLE IF NOT EXISTS "blocked_users" (
      "id" SERIAL PRIMARY KEY,
      "user_id" INTEGER NOT NULL REFERENCES "utilisateurs"("id") ON DELETE CASCADE,
      "blocked_id" INTEGER NOT NULL REFERENCES "utilisateurs"("id") ON DELETE CASCADE,
      "reason" VARCHAR(50),
      "note" VARCHAR(200),
      "created_at" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      UNIQUE ("user_id", "blocked_id")
    );
    CREATE INDEX IF NOT EXISTS "blocked_users_user_idx" ON "blocked_users"("user_id");
    CREATE INDEX IF NOT EXISTS "blocked_users_blocked_idx" ON "blocked_users"("blocked_id");
  `)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    DROP TABLE IF EXISTS "blocked_users";
  `)
}
