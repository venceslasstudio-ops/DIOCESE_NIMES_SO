import { type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

export async function up({ payload }: MigrateUpArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    -- Toggle global QR
    ALTER TABLE "settings"
      ADD COLUMN IF NOT EXISTS "qr_invitations_enabled" BOOLEAN DEFAULT false;

    -- Collection invitation-qr-codes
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

    -- Collection qr-code-usages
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
  `)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    DROP TABLE IF EXISTS "qr_code_usages" CASCADE;
    DROP TABLE IF EXISTS "invitation_qr_codes" CASCADE;

    ALTER TABLE "settings"
      DROP COLUMN IF EXISTS "qr_invitations_enabled";
  `)
}
