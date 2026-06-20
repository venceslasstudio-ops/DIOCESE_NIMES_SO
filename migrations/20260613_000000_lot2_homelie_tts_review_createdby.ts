import { type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

/**
 * Refonte contributeur LOT 2 (2026-06-13) — flux homélie texte→TTS,
 * workflow review élargi, traçabilité d'auteur.
 *
 * 1. HOMÉLIES (flux inversé, K1) :
 *    - `audio_id` devient NULLABLE (l'audio est généré par le cron TTS, plus
 *      requis à la saisie ; le texte `transcript` est désormais la source).
 *    - `audio_status` (enum pending/processing/done/error) : état de la
 *      synthèse vocale, piloté par /api/cron/generate-homelie-audio.
 *    - `tts_error` (varchar) : dernière erreur de génération, lisible en /admin.
 *    - `audio_genere` (boolean) : distingue un audio TTS d'un fichier déposé.
 *
 * 2. WORKFLOW REVIEW (K2) : valeur 'review' ajoutée aux enums de statut des
 *    événements (table + version `_evenements_v`) et de la vie de paroisse —
 *    un contributeur soumet désormais en relecture comme pour les annonces.
 *
 * 3. TRAÇABILITÉ (K10/M19) : colonne `created_by_id` (FK utilisateurs) sur
 *    evenements (+ `version_created_by_id` sur `_evenements_v`) et
 *    vie_paroisse — alimente les compteurs perso et le filtre « mes contenus ».
 *
 * Idempotent : ADD VALUE gardé par pg_enum, CREATE TYPE par pg_type, colonnes
 * en IF NOT EXISTS, contraintes par pg_constraint (même esprit que
 * 20260612_010000_scheduled_publication).
 */

export async function up({ payload }: MigrateUpArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    DO $$
    BEGIN
      -- ── 'review' sur les enums de statut (ev. + version, vie-paroisse) ──
      IF NOT EXISTS (
        SELECT 1 FROM pg_enum
        WHERE enumlabel = 'review' AND enumtypid = 'enum_evenements_statut'::regtype
      ) THEN
        ALTER TYPE enum_evenements_statut ADD VALUE 'review' BEFORE 'scheduled';
      END IF;

      IF NOT EXISTS (
        SELECT 1 FROM pg_enum
        WHERE enumlabel = 'review' AND enumtypid = 'enum__evenements_v_version_statut'::regtype
      ) THEN
        ALTER TYPE enum__evenements_v_version_statut ADD VALUE 'review' BEFORE 'scheduled';
      END IF;

      IF NOT EXISTS (
        SELECT 1 FROM pg_enum
        WHERE enumlabel = 'review' AND enumtypid = 'enum_vie_paroisse_statut'::regtype
      ) THEN
        ALTER TYPE enum_vie_paroisse_statut ADD VALUE 'review' BEFORE 'published';
      END IF;

      -- ── Enum de l'état de synthèse vocale des homélies ──
      IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_homelies_audio_status') THEN
        CREATE TYPE "public"."enum_homelies_audio_status"
          AS ENUM('pending', 'processing', 'done', 'error');
      END IF;
    END
    $$;

    -- ── Homélies : audio optionnel + champs TTS ──
    ALTER TABLE "homelies" ALTER COLUMN "audio_id" DROP NOT NULL;
    ALTER TABLE "homelies"
      ADD COLUMN IF NOT EXISTS "audio_status" "enum_homelies_audio_status";
    ALTER TABLE "homelies" ADD COLUMN IF NOT EXISTS "tts_error" varchar;
    ALTER TABLE "homelies" ADD COLUMN IF NOT EXISTS "audio_genere" boolean DEFAULT false;
    CREATE INDEX IF NOT EXISTS "homelies_audio_status_idx"
      ON "homelies" USING btree ("audio_status");

    -- ── created_by (traçabilité auteur) ──
    ALTER TABLE "evenements" ADD COLUMN IF NOT EXISTS "created_by_id" integer;
    ALTER TABLE "_evenements_v" ADD COLUMN IF NOT EXISTS "version_created_by_id" integer;
    ALTER TABLE "vie_paroisse" ADD COLUMN IF NOT EXISTS "created_by_id" integer;

    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'evenements_created_by_id_utilisateurs_id_fk'
      ) THEN
        ALTER TABLE "evenements" ADD CONSTRAINT "evenements_created_by_id_utilisateurs_id_fk"
          FOREIGN KEY ("created_by_id") REFERENCES "public"."utilisateurs"("id")
          ON DELETE set null ON UPDATE no action;
      END IF;

      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = '_evenements_v_version_created_by_id_utilisateurs_id_fk'
      ) THEN
        ALTER TABLE "_evenements_v"
          ADD CONSTRAINT "_evenements_v_version_created_by_id_utilisateurs_id_fk"
          FOREIGN KEY ("version_created_by_id") REFERENCES "public"."utilisateurs"("id")
          ON DELETE set null ON UPDATE no action;
      END IF;

      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'vie_paroisse_created_by_id_utilisateurs_id_fk'
      ) THEN
        ALTER TABLE "vie_paroisse" ADD CONSTRAINT "vie_paroisse_created_by_id_utilisateurs_id_fk"
          FOREIGN KEY ("created_by_id") REFERENCES "public"."utilisateurs"("id")
          ON DELETE set null ON UPDATE no action;
      END IF;
    END
    $$;

    CREATE INDEX IF NOT EXISTS "evenements_created_by_idx"
      ON "evenements" USING btree ("created_by_id");
    CREATE INDEX IF NOT EXISTS "_evenements_v_version_version_created_by_idx"
      ON "_evenements_v" USING btree ("version_created_by_id");
    CREATE INDEX IF NOT EXISTS "vie_paroisse_created_by_idx"
      ON "vie_paroisse" USING btree ("created_by_id");
  `)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  // PostgreSQL ne retire pas une valeur d'enum sans DROP/RECREATE : on rebascule
  // les docs 'review' en 'draft' et on laisse la valeur (inoffensive). On droppe
  // les colonnes ajoutées et l'enum audio_status (plus référencé après drop).
  await payload.db.drizzle.execute(`
    UPDATE "evenements" SET "statut" = 'draft' WHERE "statut" = 'review';
    UPDATE "_evenements_v" SET "version_statut" = 'draft' WHERE "version_statut" = 'review';
    UPDATE "vie_paroisse" SET "statut" = 'draft' WHERE "statut" = 'review';

    DROP INDEX IF EXISTS "evenements_created_by_idx";
    DROP INDEX IF EXISTS "_evenements_v_version_version_created_by_idx";
    DROP INDEX IF EXISTS "vie_paroisse_created_by_idx";
    DROP INDEX IF EXISTS "homelies_audio_status_idx";

    ALTER TABLE "evenements" DROP COLUMN IF EXISTS "created_by_id";
    ALTER TABLE "_evenements_v" DROP COLUMN IF EXISTS "version_created_by_id";
    ALTER TABLE "vie_paroisse" DROP COLUMN IF EXISTS "created_by_id";

    ALTER TABLE "homelies" DROP COLUMN IF EXISTS "audio_status";
    ALTER TABLE "homelies" DROP COLUMN IF EXISTS "tts_error";
    ALTER TABLE "homelies" DROP COLUMN IF EXISTS "audio_genere";

    DROP TYPE IF EXISTS "public"."enum_homelies_audio_status";
  `)
}
