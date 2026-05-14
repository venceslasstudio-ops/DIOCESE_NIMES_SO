import { type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

export async function up({ payload }: MigrateUpArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    CREATE TABLE IF NOT EXISTS "contacts_urgence" (
      "id" serial PRIMARY KEY NOT NULL,
      "veille_obseques" varchar NOT NULL DEFAULT '+33608938107',
      "email" varchar NOT NULL DEFAULT 'contact@nimes-sud.catholique.fr',
      "notes" varchar,
      "updated_at" timestamp(3) with time zone NOT NULL DEFAULT now(),
      "created_at" timestamp(3) with time zone NOT NULL DEFAULT now()
    );
  `)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    DROP TABLE IF EXISTS "contacts_urgence";
  `)
}
