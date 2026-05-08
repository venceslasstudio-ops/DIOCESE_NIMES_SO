import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload: _payload, req: _req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_paroisses_horaires_actifs" AS ENUM('ete', 'hiver');
  CREATE TABLE "paroisses" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nom" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"adresse" varchar,
  	"telephone" varchar,
  	"email" varchar,
  	"photo_couv_url" varchar,
  	"couleur" varchar,
  	"horaires_ete" jsonb,
  	"horaires_hiver" jsonb,
  	"horaires_actifs" "enum_paroisses_horaires_actifs" DEFAULT 'hiver',
  	"adoration" varchar,
  	"confession" varchar,
  	"chapelet" varchar,
  	"coordonnees_gps_lat" numeric,
  	"coordonnees_gps_lng" numeric,
  	"description" jsonb,
  	"couleur_liturgique_if_principale" boolean DEFAULT false,
  	"ordre_affichage" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "settings" DROP CONSTRAINT "settings_default_parish_id_utilisateurs_id_fk";
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "paroisses_id" integer;
  CREATE UNIQUE INDEX "paroisses_slug_idx" ON "paroisses" USING btree ("slug");
  CREATE INDEX "paroisses_updated_at_idx" ON "paroisses" USING btree ("updated_at");
  CREATE INDEX "paroisses_created_at_idx" ON "paroisses" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_paroisses_fk" FOREIGN KEY ("paroisses_id") REFERENCES "public"."paroisses"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "settings" ADD CONSTRAINT "settings_default_parish_id_paroisses_id_fk" FOREIGN KEY ("default_parish_id") REFERENCES "public"."paroisses"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_paroisses_id_idx" ON "payload_locked_documents_rels" USING btree ("paroisses_id");`)
}

export async function down({ db, payload: _payload, req: _req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "paroisses" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "paroisses" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_paroisses_fk";
  
  ALTER TABLE "settings" DROP CONSTRAINT "settings_default_parish_id_paroisses_id_fk";
  
  DROP INDEX "payload_locked_documents_rels_paroisses_id_idx";
  ALTER TABLE "settings" ADD CONSTRAINT "settings_default_parish_id_utilisateurs_id_fk" FOREIGN KEY ("default_parish_id") REFERENCES "public"."utilisateurs"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "paroisses_id";
  DROP TYPE "public"."enum_paroisses_horaires_actifs";`)
}
