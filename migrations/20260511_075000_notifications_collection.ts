import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Story 5.3 — Collection Notifications.
 *
 * Crée la table `notifications` avec l'enum des types et les index de base.
 * L'index composite (user, read, createdAt) est ajouté dans une migration
 * séparée pour contrôler le nom exact (`idx_notifications_user_read_createdAt`).
 */

export async function up({ db, payload: _payload, req: _req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TYPE "public"."enum_notifications_type" AS ENUM(
      'annonce', 'homelie', 'evenement', 'mission', 'intention',
      'commentaire', 'message', 'moderation', 'systeme'
    );

    CREATE TABLE "notifications" (
      "id" serial PRIMARY KEY NOT NULL,
      "user_id" integer NOT NULL,
      "type" "public"."enum_notifications_type" NOT NULL,
      "title" varchar(80) NOT NULL,
      "body" varchar(200),
      "url" varchar NOT NULL,
      "image_url" varchar,
      "read" boolean DEFAULT false,
      "read_at" timestamp(3) with time zone,
      "group_key" varchar,
      "meta" jsonb,
      "delivered_via" jsonb,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    ALTER TABLE "notifications"
      ADD CONSTRAINT "notifications_user_id_fk"
      FOREIGN KEY ("user_id")
      REFERENCES "public"."utilisateurs"("id")
      ON DELETE cascade
      ON UPDATE no action;

    CREATE INDEX "notifications_user_id_idx" ON "notifications" USING btree ("user_id");
    CREATE INDEX "notifications_type_idx" ON "notifications" USING btree ("type");
    CREATE INDEX "notifications_read_idx" ON "notifications" USING btree ("read");
    CREATE INDEX "notifications_group_key_idx" ON "notifications" USING btree ("group_key");
    CREATE INDEX "notifications_updated_at_idx" ON "notifications" USING btree ("updated_at");
    CREATE INDEX "notifications_created_at_idx" ON "notifications" USING btree ("created_at");
  `)
}

export async function down({ db, payload: _payload, req: _req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP TABLE "notifications" CASCADE;
    DROP TYPE "public"."enum_notifications_type";
  `)
}
