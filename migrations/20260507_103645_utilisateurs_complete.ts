import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload: _payload, req: _req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "utilisateurs_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"paroisses_id" integer
  );
  
  ALTER TABLE "utilisateurs" ADD COLUMN "photo_url" varchar;
  ALTER TABLE "utilisateurs" ADD COLUMN "photo_saint_slug" varchar;
  ALTER TABLE "utilisateurs" ADD COLUMN "paroisse_id" integer;
  ALTER TABLE "utilisateurs" ADD COLUMN "bio" varchar;
  ALTER TABLE "utilisateurs" ADD COLUMN "champs_custom" jsonb;
  ALTER TABLE "utilisateurs" ADD COLUMN "push_subscription" jsonb;
  ALTER TABLE "utilisateurs" ADD COLUMN "notif_prefs" jsonb DEFAULT '{"annonces":true,"homelies":true,"evenements":true,"communaute":true,"benevolat":true}'::jsonb;
  ALTER TABLE "utilisateurs" ADD COLUMN "email_digest_opt_in" boolean DEFAULT false;
  ALTER TABLE "utilisateurs" ADD COLUMN "accepted_cgu_version" varchar;
  ALTER TABLE "utilisateurs" ADD COLUMN "accepted_confidentialite_version" varchar;
  ALTER TABLE "utilisateurs" ADD COLUMN "archived" boolean DEFAULT false;
  ALTER TABLE "utilisateurs" ADD COLUMN "archived_at" timestamp(3) with time zone;
  ALTER TABLE "utilisateurs_rels" ADD CONSTRAINT "utilisateurs_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."utilisateurs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "utilisateurs_rels" ADD CONSTRAINT "utilisateurs_rels_paroisses_fk" FOREIGN KEY ("paroisses_id") REFERENCES "public"."paroisses"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "utilisateurs_rels_order_idx" ON "utilisateurs_rels" USING btree ("order");
  CREATE INDEX "utilisateurs_rels_parent_idx" ON "utilisateurs_rels" USING btree ("parent_id");
  CREATE INDEX "utilisateurs_rels_path_idx" ON "utilisateurs_rels" USING btree ("path");
  CREATE INDEX "utilisateurs_rels_paroisses_id_idx" ON "utilisateurs_rels" USING btree ("paroisses_id");
  ALTER TABLE "utilisateurs" ADD CONSTRAINT "utilisateurs_paroisse_id_paroisses_id_fk" FOREIGN KEY ("paroisse_id") REFERENCES "public"."paroisses"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "utilisateurs_paroisse_idx" ON "utilisateurs" USING btree ("paroisse_id");`)
}

export async function down({ db, payload: _payload, req: _req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "utilisateurs_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "utilisateurs_rels" CASCADE;
  ALTER TABLE "utilisateurs" DROP CONSTRAINT "utilisateurs_paroisse_id_paroisses_id_fk";
  
  DROP INDEX "utilisateurs_paroisse_idx";
  ALTER TABLE "utilisateurs" DROP COLUMN "photo_url";
  ALTER TABLE "utilisateurs" DROP COLUMN "photo_saint_slug";
  ALTER TABLE "utilisateurs" DROP COLUMN "paroisse_id";
  ALTER TABLE "utilisateurs" DROP COLUMN "bio";
  ALTER TABLE "utilisateurs" DROP COLUMN "champs_custom";
  ALTER TABLE "utilisateurs" DROP COLUMN "push_subscription";
  ALTER TABLE "utilisateurs" DROP COLUMN "notif_prefs";
  ALTER TABLE "utilisateurs" DROP COLUMN "email_digest_opt_in";
  ALTER TABLE "utilisateurs" DROP COLUMN "accepted_cgu_version";
  ALTER TABLE "utilisateurs" DROP COLUMN "accepted_confidentialite_version";
  ALTER TABLE "utilisateurs" DROP COLUMN "archived";
  ALTER TABLE "utilisateurs" DROP COLUMN "archived_at";`)
}
