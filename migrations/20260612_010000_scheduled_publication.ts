import { type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

/**
 * Programmation de publication (refonte contributeur 2026-06).
 *
 * - Ajoute la valeur 'scheduled' aux enums de statut des annonces et des
 *   événements (tables principales + tables de versions `_annonces_v` /
 *   `_evenements_v`, les deux collections ayant `versions: true`).
 * - Ajoute la colonne `date_publication_programmee` (timestamptz, nullable)
 *   sur annonces/evenements + `version_date_publication_programmee` sur les
 *   tables de versions.
 * - Index simple sur la date pour la requête du cron publish-scheduled
 *   (`statut = 'scheduled' AND date_publication_programmee <= now()`).
 *   NB : pas d'index partiel `WHERE statut = 'scheduled'` — PostgreSQL
 *   interdit d'utiliser une valeur d'enum ajoutée dans la même transaction.
 *
 * ALTER TYPE ... ADD VALUE est idempotent via DO $$ + pg_enum (même pattern
 * que 20260512_200000_evenements_categorie_enums).
 */

export async function up({ payload }: MigrateUpArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_enum
        WHERE enumlabel = 'scheduled'
          AND enumtypid = 'enum_annonces_statut'::regtype
      ) THEN
        ALTER TYPE enum_annonces_statut ADD VALUE 'scheduled' BEFORE 'published';
      END IF;

      IF NOT EXISTS (
        SELECT 1 FROM pg_enum
        WHERE enumlabel = 'scheduled'
          AND enumtypid = 'enum__annonces_v_version_statut'::regtype
      ) THEN
        ALTER TYPE enum__annonces_v_version_statut ADD VALUE 'scheduled' BEFORE 'published';
      END IF;

      IF NOT EXISTS (
        SELECT 1 FROM pg_enum
        WHERE enumlabel = 'scheduled'
          AND enumtypid = 'enum_evenements_statut'::regtype
      ) THEN
        ALTER TYPE enum_evenements_statut ADD VALUE 'scheduled' BEFORE 'published';
      END IF;

      IF NOT EXISTS (
        SELECT 1 FROM pg_enum
        WHERE enumlabel = 'scheduled'
          AND enumtypid = 'enum__evenements_v_version_statut'::regtype
      ) THEN
        ALTER TYPE enum__evenements_v_version_statut ADD VALUE 'scheduled' BEFORE 'published';
      END IF;
    END
    $$;

    ALTER TABLE "annonces"
      ADD COLUMN IF NOT EXISTS "date_publication_programmee" timestamp(3) with time zone;
    ALTER TABLE "_annonces_v"
      ADD COLUMN IF NOT EXISTS "version_date_publication_programmee" timestamp(3) with time zone;

    ALTER TABLE "evenements"
      ADD COLUMN IF NOT EXISTS "date_publication_programmee" timestamp(3) with time zone;
    ALTER TABLE "_evenements_v"
      ADD COLUMN IF NOT EXISTS "version_date_publication_programmee" timestamp(3) with time zone;

    CREATE INDEX IF NOT EXISTS "annonces_date_publication_programmee_idx"
      ON "annonces" ("date_publication_programmee")
      WHERE "date_publication_programmee" IS NOT NULL;
    CREATE INDEX IF NOT EXISTS "evenements_date_publication_programmee_idx"
      ON "evenements" ("date_publication_programmee")
      WHERE "date_publication_programmee" IS NOT NULL;
  `)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  // PostgreSQL ne permet pas de retirer une valeur d'enum sans DROP/RECREATE
  // du type : on remet les docs scheduled en draft et on droppe les colonnes ;
  // la valeur 'scheduled' reste dans les enums (inoffensive, plus utilisée).
  await payload.db.drizzle.execute(`
    UPDATE "annonces" SET "statut" = 'draft' WHERE "statut" = 'scheduled';
    UPDATE "_annonces_v" SET "version_statut" = 'draft' WHERE "version_statut" = 'scheduled';
    UPDATE "evenements" SET "statut" = 'draft' WHERE "statut" = 'scheduled';
    UPDATE "_evenements_v" SET "version_statut" = 'draft' WHERE "version_statut" = 'scheduled';

    DROP INDEX IF EXISTS "annonces_date_publication_programmee_idx";
    DROP INDEX IF EXISTS "evenements_date_publication_programmee_idx";

    ALTER TABLE "annonces" DROP COLUMN IF EXISTS "date_publication_programmee";
    ALTER TABLE "_annonces_v" DROP COLUMN IF EXISTS "version_date_publication_programmee";
    ALTER TABLE "evenements" DROP COLUMN IF EXISTS "date_publication_programmee";
    ALTER TABLE "_evenements_v" DROP COLUMN IF EXISTS "version_date_publication_programmee";
  `)
}
