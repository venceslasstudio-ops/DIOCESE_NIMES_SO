import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload: _payload, req: _req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TYPE "public"."enum_newsletter_subscribers_status" AS ENUM(
      'pending_confirmation', 'confirmed', 'unsubscribed', 'bounced'
    );

    CREATE TYPE "public"."enum_newsletter_subscribers_source" AS ENUM(
      'iOS install prompt', 'page newsletter', 'footer signup', 'inscription compte', 'admin'
    );

    CREATE TABLE "newsletter_subscribers" (
      "id" serial PRIMARY KEY NOT NULL,
      "email" varchar NOT NULL,
      "prenom" varchar(60),
      "paroisse_principale_id" integer,
      "status" "public"."enum_newsletter_subscribers_status" DEFAULT 'pending_confirmation' NOT NULL,
      "confirmation_token" varchar,
      "source" "public"."enum_newsletter_subscribers_source" DEFAULT 'page newsletter' NOT NULL,
      "consent_version" varchar,
      "ip_hash" varchar,
      "subscribed_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "confirmed_at" timestamp(3) with time zone,
      "unsubscribed_at" timestamp(3) with time zone,
      "bounced_at" timestamp(3) with time zone,
      "last_email_sent_at" timestamp(3) with time zone,
      "last_email_opened_at" timestamp(3) with time zone,
      "last_email_bounced_at" timestamp(3) with time zone,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    ALTER TABLE "newsletter_subscribers"
      ADD CONSTRAINT "newsletter_subscribers_paroisse_principale_id_paroisses_id_fk"
      FOREIGN KEY ("paroisse_principale_id")
      REFERENCES "public"."paroisses"("id")
      ON DELETE set null
      ON UPDATE no action;

    -- Index unique case-insensitive sur email via colonne générée
    ALTER TABLE "newsletter_subscribers"
      ADD COLUMN "email_lc" varchar GENERATED ALWAYS AS (lower("email")) STORED;

    CREATE UNIQUE INDEX "newsletter_subscribers_email_lc_idx" ON "newsletter_subscribers" USING btree ("email_lc");
    CREATE INDEX "newsletter_subscribers_status_idx" ON "newsletter_subscribers" USING btree ("status");
    CREATE INDEX "newsletter_subscribers_subscribed_at_idx" ON "newsletter_subscribers" USING btree ("subscribed_at");
    CREATE INDEX "newsletter_subscribers_paroisse_idx" ON "newsletter_subscribers" USING btree ("paroisse_principale_id");
    CREATE INDEX "newsletter_subscribers_updated_at_idx" ON "newsletter_subscribers" USING btree ("updated_at");
    CREATE INDEX "newsletter_subscribers_created_at_idx" ON "newsletter_subscribers" USING btree ("created_at");
  `)
}

export async function down({ db, payload: _payload, req: _req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP TABLE "newsletter_subscribers" CASCADE;
    DROP TYPE "public"."enum_newsletter_subscribers_status";
    DROP TYPE "public"."enum_newsletter_subscribers_source";
  `)
}
