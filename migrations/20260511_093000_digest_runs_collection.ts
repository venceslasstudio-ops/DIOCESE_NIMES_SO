import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload: _payload, req: _req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TYPE "public"."enum_digest_runs_status" AS ENUM(
      'composing', 'awaiting_validation', 'validated', 'sending', 'sent', 'cancelled', 'error'
    );

    CREATE TABLE "digest_runs" (
      "id" serial PRIMARY KEY NOT NULL,
      "week_i_s_o" varchar NOT NULL,
      "composed_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "validated_at" timestamp(3) with time zone,
      "sent_at" timestamp(3) with time zone,
      "status" "public"."enum_digest_runs_status" DEFAULT 'composing' NOT NULL,
      "validated_by_id" integer,
      "cancelled_reason" varchar,
      "recipients_count" numeric DEFAULT 0 NOT NULL,
      "error_count" numeric DEFAULT 0 NOT NULL,
      "success_count" numeric DEFAULT 0 NOT NULL,
      "preview_snapshot" jsonb NOT NULL,
      "pilot_recipient_ids" jsonb,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    ALTER TABLE "digest_runs"
      ADD CONSTRAINT "digest_runs_validated_by_id_utilisateurs_id_fk"
      FOREIGN KEY ("validated_by_id")
      REFERENCES "public"."utilisateurs"("id")
      ON DELETE set null
      ON UPDATE no action;

    CREATE UNIQUE INDEX "digest_runs_week_i_s_o_idx" ON "digest_runs" USING btree ("week_i_s_o");
    CREATE INDEX "digest_runs_status_idx" ON "digest_runs" USING btree ("status");
    CREATE INDEX "digest_runs_validated_by_idx" ON "digest_runs" USING btree ("validated_by_id");
    CREATE INDEX "digest_runs_updated_at_idx" ON "digest_runs" USING btree ("updated_at");
    CREATE INDEX "digest_runs_created_at_idx" ON "digest_runs" USING btree ("created_at");
  `)
}

export async function down({ db, payload: _payload, req: _req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP TABLE "digest_runs" CASCADE;
    DROP TYPE "public"."enum_digest_runs_status";
  `)
}
