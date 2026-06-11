import { type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

/**
 * Écrémage v2 (2026-06-12) : suppression des fonctionnalités jamais abouties
 * « invitations QR » (collections invitation-qr-codes + qr-code-usages, toggle
 * settings.qr_invitations_enabled) et « export RGPD en file » (collection
 * export-jobs — remplacé par un process manuel via email, cf.
 * /parametres/compte). Les collections correspondantes sont retirées de
 * payload.config.ts dans le même commit.
 *
 * On retire aussi les colonnes de payload_locked_documents_rels ajoutées par
 * 20260521_180000_locked_documents_missing_fks pour ces trois collections.
 *
 * Le down recrée tables, index et colonnes à l'identique des migrations
 * d'origine (20260511_220000_qr_invitations, 20260511_230000_export_jobs,
 * 20260521_180000_locked_documents_missing_fks) pour réversibilité.
 */

export async function up({ payload }: MigrateUpArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    ALTER TABLE "payload_locked_documents_rels"
      DROP COLUMN IF EXISTS "export_jobs_id",
      DROP COLUMN IF EXISTS "invitation_qr_codes_id",
      DROP COLUMN IF EXISTS "qr_code_usages_id";

    DROP TABLE IF EXISTS "qr_code_usages" CASCADE;
    DROP TABLE IF EXISTS "invitation_qr_codes" CASCADE;
    DROP TABLE IF EXISTS "export_jobs" CASCADE;

    ALTER TABLE "settings"
      DROP COLUMN IF EXISTS "qr_invitations_enabled";
  `)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    ALTER TABLE "settings"
      ADD COLUMN IF NOT EXISTS "qr_invitations_enabled" BOOLEAN DEFAULT false;

    CREATE TABLE IF NOT EXISTS "invitation_qr_codes" (
      "id" SERIAL PRIMARY KEY,
      "label" VARCHAR(80) NOT NULL,
      "code" VARCHAR NOT NULL UNIQUE,
      "paroisse_id" INTEGER NOT NULL REFERENCES "paroisses"("id") ON DELETE CASCADE,
      "evenement_id" INTEGER REFERENCES "evenements"("id") ON DELETE SET NULL,
      "created_by_id" INTEGER NOT NULL REFERENCES "utilisateurs"("id") ON DELETE CASCADE,
      "valid_from" TIMESTAMP WITH TIME ZONE NOT NULL,
      "valid_until" TIMESTAMP WITH TIME ZONE NOT NULL,
      "max_uses" INTEGER DEFAULT 100,
      "used_count" INTEGER DEFAULT 0,
      "requires_email_verification" BOOLEAN DEFAULT true,
      "auto_follow_paroisse" BOOLEAN DEFAULT true,
      "welcome_message" VARCHAR(500),
      "patron_saint_slug" VARCHAR,
      "revoked" BOOLEAN DEFAULT false,
      "revoked_at" TIMESTAMP WITH TIME ZONE,
      "revoked_reason" VARCHAR,
      "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      "created_at" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS "invitation_qr_codes_code_idx" ON "invitation_qr_codes"("code");
    CREATE INDEX IF NOT EXISTS "invitation_qr_codes_valid_until_revoked_idx" ON "invitation_qr_codes"("valid_until", "revoked");
    CREATE INDEX IF NOT EXISTS "invitation_qr_codes_paroisse_idx" ON "invitation_qr_codes"("paroisse_id");
    CREATE INDEX IF NOT EXISTS "invitation_qr_codes_created_by_idx" ON "invitation_qr_codes"("created_by_id");
    CREATE INDEX IF NOT EXISTS "invitation_qr_codes_updated_at_idx" ON "invitation_qr_codes"("updated_at");
    CREATE INDEX IF NOT EXISTS "invitation_qr_codes_created_at_idx" ON "invitation_qr_codes"("created_at");

    CREATE TABLE IF NOT EXISTS "qr_code_usages" (
      "id" SERIAL PRIMARY KEY,
      "qr_code_id" INTEGER NOT NULL REFERENCES "invitation_qr_codes"("id") ON DELETE CASCADE,
      "user_id" INTEGER NOT NULL REFERENCES "utilisateurs"("id") ON DELETE CASCADE,
      "ip" VARCHAR,
      "user_agent" VARCHAR(200),
      "used_at" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      "verification_granted" BOOLEAN DEFAULT false,
      "verification_reason" VARCHAR,
      "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      "created_at" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    CREATE UNIQUE INDEX IF NOT EXISTS "qr_code_usages_qr_user_unique_idx"
      ON "qr_code_usages"("qr_code_id", "user_id");
    CREATE INDEX IF NOT EXISTS "qr_code_usages_qr_code_idx" ON "qr_code_usages"("qr_code_id");
    CREATE INDEX IF NOT EXISTS "qr_code_usages_user_idx" ON "qr_code_usages"("user_id");
    CREATE INDEX IF NOT EXISTS "qr_code_usages_updated_at_idx" ON "qr_code_usages"("updated_at");
    CREATE INDEX IF NOT EXISTS "qr_code_usages_created_at_idx" ON "qr_code_usages"("created_at");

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

    ALTER TABLE "payload_locked_documents_rels"
      ADD COLUMN IF NOT EXISTS "export_jobs_id" INTEGER,
      ADD COLUMN IF NOT EXISTS "invitation_qr_codes_id" INTEGER,
      ADD COLUMN IF NOT EXISTS "qr_code_usages_id" INTEGER;

    DO $do$ BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'payload_locked_documents_rels_export_jobs_fk'
          AND conrelid = 'payload_locked_documents_rels'::regclass
      ) THEN
        ALTER TABLE "payload_locked_documents_rels"
          ADD CONSTRAINT "payload_locked_documents_rels_export_jobs_fk"
          FOREIGN KEY ("export_jobs_id") REFERENCES "export_jobs"("id") ON DELETE CASCADE;
      END IF;
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'payload_locked_documents_rels_invitation_qr_codes_fk'
          AND conrelid = 'payload_locked_documents_rels'::regclass
      ) THEN
        ALTER TABLE "payload_locked_documents_rels"
          ADD CONSTRAINT "payload_locked_documents_rels_invitation_qr_codes_fk"
          FOREIGN KEY ("invitation_qr_codes_id") REFERENCES "invitation_qr_codes"("id") ON DELETE CASCADE;
      END IF;
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'payload_locked_documents_rels_qr_code_usages_fk'
          AND conrelid = 'payload_locked_documents_rels'::regclass
      ) THEN
        ALTER TABLE "payload_locked_documents_rels"
          ADD CONSTRAINT "payload_locked_documents_rels_qr_code_usages_fk"
          FOREIGN KEY ("qr_code_usages_id") REFERENCES "qr_code_usages"("id") ON DELETE CASCADE;
      END IF;
    END $do$;

    CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_export_jobs_id_idx"
      ON "payload_locked_documents_rels" ("export_jobs_id");
    CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_invitation_qr_codes_id_idx"
      ON "payload_locked_documents_rels" ("invitation_qr_codes_id");
    CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_qr_code_usages_id_idx"
      ON "payload_locked_documents_rels" ("qr_code_usages_id");
  `)
}
