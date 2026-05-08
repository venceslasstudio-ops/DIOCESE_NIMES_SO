/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/consistent-type-imports */
import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_evenements_categorie" AS ENUM('messe', 'catechese', 'reunion', 'kermesse', 'pelerinage', 'concert', 'formation', 'adoration', 'autre');
  CREATE TYPE "public"."enum_evenements_categorie_speciale" AS ENUM('premier-vendredi-nde', 'messe-chrismale', 'retraite-diocesaine', 'procession-corpus-christi', 'semaine-sainte');
  CREATE TYPE "public"."enum_evenements_statut" AS ENUM('draft', 'published', 'annule');
  CREATE TYPE "public"."enum_evenements_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__evenements_v_version_categorie" AS ENUM('messe', 'catechese', 'reunion', 'kermesse', 'pelerinage', 'concert', 'formation', 'adoration', 'autre');
  CREATE TYPE "public"."enum__evenements_v_version_categorie_speciale" AS ENUM('premier-vendredi-nde', 'messe-chrismale', 'retraite-diocesaine', 'procession-corpus-christi', 'semaine-sainte');
  CREATE TYPE "public"."enum__evenements_v_version_statut" AS ENUM('draft', 'published', 'annule');
  CREATE TYPE "public"."enum__evenements_v_version_status" AS ENUM('draft', 'published');
  CREATE TABLE "evenements" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"titre" varchar,
  	"slug" varchar,
  	"description" jsonb,
  	"date_debut" timestamp(3) with time zone,
  	"date_fin" timestamp(3) with time zone,
  	"rrule" varchar,
  	"lieu" varchar,
  	"lieu_gps_lat" numeric,
  	"lieu_gps_lng" numeric,
  	"places" numeric,
  	"inscription_active" boolean DEFAULT false,
  	"categorie" "enum_evenements_categorie",
  	"categorie_speciale" "enum_evenements_categorie_speciale",
  	"image_id" integer,
  	"wp_synced" boolean DEFAULT false,
  	"wp_post_id" numeric,
  	"statut" "enum_evenements_statut" DEFAULT 'draft',
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_evenements_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "evenements_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"paroisses_id" integer
  );
  
  CREATE TABLE "_evenements_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_titre" varchar,
  	"version_slug" varchar,
  	"version_description" jsonb,
  	"version_date_debut" timestamp(3) with time zone,
  	"version_date_fin" timestamp(3) with time zone,
  	"version_rrule" varchar,
  	"version_lieu" varchar,
  	"version_lieu_gps_lat" numeric,
  	"version_lieu_gps_lng" numeric,
  	"version_places" numeric,
  	"version_inscription_active" boolean DEFAULT false,
  	"version_categorie" "enum__evenements_v_version_categorie",
  	"version_categorie_speciale" "enum__evenements_v_version_categorie_speciale",
  	"version_image_id" integer,
  	"version_wp_synced" boolean DEFAULT false,
  	"version_wp_post_id" numeric,
  	"version_statut" "enum__evenements_v_version_statut" DEFAULT 'draft',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__evenements_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "_evenements_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"paroisses_id" integer
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "evenements_id" integer;
  ALTER TABLE "evenements" ADD CONSTRAINT "evenements_image_id_medias_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "evenements_rels" ADD CONSTRAINT "evenements_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."evenements"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "evenements_rels" ADD CONSTRAINT "evenements_rels_paroisses_fk" FOREIGN KEY ("paroisses_id") REFERENCES "public"."paroisses"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_evenements_v" ADD CONSTRAINT "_evenements_v_parent_id_evenements_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."evenements"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_evenements_v" ADD CONSTRAINT "_evenements_v_version_image_id_medias_id_fk" FOREIGN KEY ("version_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_evenements_v_rels" ADD CONSTRAINT "_evenements_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_evenements_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_evenements_v_rels" ADD CONSTRAINT "_evenements_v_rels_paroisses_fk" FOREIGN KEY ("paroisses_id") REFERENCES "public"."paroisses"("id") ON DELETE cascade ON UPDATE no action;
  CREATE UNIQUE INDEX "evenements_slug_idx" ON "evenements" USING btree ("slug");
  CREATE INDEX "evenements_image_idx" ON "evenements" USING btree ("image_id");
  CREATE INDEX "evenements_updated_at_idx" ON "evenements" USING btree ("updated_at");
  CREATE INDEX "evenements_created_at_idx" ON "evenements" USING btree ("created_at");
  CREATE INDEX "evenements__status_idx" ON "evenements" USING btree ("_status");
  CREATE INDEX "evenements_rels_order_idx" ON "evenements_rels" USING btree ("order");
  CREATE INDEX "evenements_rels_parent_idx" ON "evenements_rels" USING btree ("parent_id");
  CREATE INDEX "evenements_rels_path_idx" ON "evenements_rels" USING btree ("path");
  CREATE INDEX "evenements_rels_paroisses_id_idx" ON "evenements_rels" USING btree ("paroisses_id");
  CREATE INDEX "_evenements_v_parent_idx" ON "_evenements_v" USING btree ("parent_id");
  CREATE INDEX "_evenements_v_version_version_slug_idx" ON "_evenements_v" USING btree ("version_slug");
  CREATE INDEX "_evenements_v_version_version_image_idx" ON "_evenements_v" USING btree ("version_image_id");
  CREATE INDEX "_evenements_v_version_version_updated_at_idx" ON "_evenements_v" USING btree ("version_updated_at");
  CREATE INDEX "_evenements_v_version_version_created_at_idx" ON "_evenements_v" USING btree ("version_created_at");
  CREATE INDEX "_evenements_v_version_version__status_idx" ON "_evenements_v" USING btree ("version__status");
  CREATE INDEX "_evenements_v_created_at_idx" ON "_evenements_v" USING btree ("created_at");
  CREATE INDEX "_evenements_v_updated_at_idx" ON "_evenements_v" USING btree ("updated_at");
  CREATE INDEX "_evenements_v_latest_idx" ON "_evenements_v" USING btree ("latest");
  CREATE INDEX "_evenements_v_rels_order_idx" ON "_evenements_v_rels" USING btree ("order");
  CREATE INDEX "_evenements_v_rels_parent_idx" ON "_evenements_v_rels" USING btree ("parent_id");
  CREATE INDEX "_evenements_v_rels_path_idx" ON "_evenements_v_rels" USING btree ("path");
  CREATE INDEX "_evenements_v_rels_paroisses_id_idx" ON "_evenements_v_rels" USING btree ("paroisses_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_evenements_fk" FOREIGN KEY ("evenements_id") REFERENCES "public"."evenements"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_evenements_id_idx" ON "payload_locked_documents_rels" USING btree ("evenements_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "evenements" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "evenements_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_evenements_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_evenements_v_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "evenements" CASCADE;
  DROP TABLE "evenements_rels" CASCADE;
  DROP TABLE "_evenements_v" CASCADE;
  DROP TABLE "_evenements_v_rels" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_evenements_fk";

  DROP INDEX IF EXISTS "payload_locked_documents_rels_evenements_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "evenements_id";
  DROP TYPE "public"."enum_evenements_categorie";
  DROP TYPE "public"."enum_evenements_categorie_speciale";
  DROP TYPE "public"."enum_evenements_statut";
  DROP TYPE "public"."enum_evenements_status";
  DROP TYPE "public"."enum__evenements_v_version_categorie";
  DROP TYPE "public"."enum__evenements_v_version_categorie_speciale";
  DROP TYPE "public"."enum__evenements_v_version_statut";
  DROP TYPE "public"."enum__evenements_v_version_status";`)
}
