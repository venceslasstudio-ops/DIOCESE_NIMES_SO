import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_groupes_categorie_groupe" AS ENUM('chorale', 'catechese', 'scouts', 'eap', 'equipes-notre-dame', 'saint-vincent', 'jeunes', 'seniors', 'service', 'liturgie', 'autre');
  CREATE TYPE "public"."enum_groupes_statut" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_groupes_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__groupes_v_version_categorie_groupe" AS ENUM('chorale', 'catechese', 'scouts', 'eap', 'equipes-notre-dame', 'saint-vincent', 'jeunes', 'seniors', 'service', 'liturgie', 'autre');
  CREATE TYPE "public"."enum__groupes_v_version_statut" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__groupes_v_version_status" AS ENUM('draft', 'published');
  CREATE TABLE "groupes_documents" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"titre" varchar,
  	"fichier_id" integer
  );
  
  CREATE TABLE "groupes" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nom" varchar,
  	"slug" varchar,
  	"description" jsonb,
  	"paroisse_id" integer,
  	"categorie_groupe" "enum_groupes_categorie_groupe",
  	"responsable_nom" varchar,
  	"responsable_email" varchar,
  	"responsable_telephone" varchar,
  	"image_id" integer,
  	"actif" boolean DEFAULT true,
  	"ordre_priorite" numeric DEFAULT 0,
  	"statut" "enum_groupes_statut" DEFAULT 'draft',
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_groupes_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_groupes_v_version_documents" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"titre" varchar,
  	"fichier_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_groupes_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_nom" varchar,
  	"version_slug" varchar,
  	"version_description" jsonb,
  	"version_paroisse_id" integer,
  	"version_categorie_groupe" "enum__groupes_v_version_categorie_groupe",
  	"version_responsable_nom" varchar,
  	"version_responsable_email" varchar,
  	"version_responsable_telephone" varchar,
  	"version_image_id" integer,
  	"version_actif" boolean DEFAULT true,
  	"version_ordre_priorite" numeric DEFAULT 0,
  	"version_statut" "enum__groupes_v_version_statut" DEFAULT 'draft',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__groupes_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "groupes_id" integer;
  ALTER TABLE "groupes_documents" ADD CONSTRAINT "groupes_documents_fichier_id_medias_id_fk" FOREIGN KEY ("fichier_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "groupes_documents" ADD CONSTRAINT "groupes_documents_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."groupes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "groupes" ADD CONSTRAINT "groupes_paroisse_id_paroisses_id_fk" FOREIGN KEY ("paroisse_id") REFERENCES "public"."paroisses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "groupes" ADD CONSTRAINT "groupes_image_id_medias_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_groupes_v_version_documents" ADD CONSTRAINT "_groupes_v_version_documents_fichier_id_medias_id_fk" FOREIGN KEY ("fichier_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_groupes_v_version_documents" ADD CONSTRAINT "_groupes_v_version_documents_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_groupes_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_groupes_v" ADD CONSTRAINT "_groupes_v_parent_id_groupes_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."groupes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_groupes_v" ADD CONSTRAINT "_groupes_v_version_paroisse_id_paroisses_id_fk" FOREIGN KEY ("version_paroisse_id") REFERENCES "public"."paroisses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_groupes_v" ADD CONSTRAINT "_groupes_v_version_image_id_medias_id_fk" FOREIGN KEY ("version_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "groupes_documents_order_idx" ON "groupes_documents" USING btree ("_order");
  CREATE INDEX "groupes_documents_parent_id_idx" ON "groupes_documents" USING btree ("_parent_id");
  CREATE INDEX "groupes_documents_fichier_idx" ON "groupes_documents" USING btree ("fichier_id");
  CREATE UNIQUE INDEX "groupes_slug_idx" ON "groupes" USING btree ("slug");
  CREATE INDEX "groupes_paroisse_idx" ON "groupes" USING btree ("paroisse_id");
  CREATE INDEX "groupes_image_idx" ON "groupes" USING btree ("image_id");
  CREATE INDEX "groupes_statut_idx" ON "groupes" USING btree ("statut");
  CREATE INDEX "groupes_categorie_groupe_idx" ON "groupes" USING btree ("categorie_groupe");
  CREATE INDEX "groupes_ordre_priorite_idx" ON "groupes" USING btree ("ordre_priorite");
  CREATE INDEX "groupes_updated_at_idx" ON "groupes" USING btree ("updated_at");
  CREATE INDEX "groupes_created_at_idx" ON "groupes" USING btree ("created_at");
  CREATE INDEX "groupes__status_idx" ON "groupes" USING btree ("_status");
  CREATE INDEX "_groupes_v_version_documents_order_idx" ON "_groupes_v_version_documents" USING btree ("_order");
  CREATE INDEX "_groupes_v_version_documents_parent_id_idx" ON "_groupes_v_version_documents" USING btree ("_parent_id");
  CREATE INDEX "_groupes_v_version_documents_fichier_idx" ON "_groupes_v_version_documents" USING btree ("fichier_id");
  CREATE INDEX "_groupes_v_parent_idx" ON "_groupes_v" USING btree ("parent_id");
  CREATE INDEX "_groupes_v_version_version_slug_idx" ON "_groupes_v" USING btree ("version_slug");
  CREATE INDEX "_groupes_v_version_version_paroisse_idx" ON "_groupes_v" USING btree ("version_paroisse_id");
  CREATE INDEX "_groupes_v_version_version_image_idx" ON "_groupes_v" USING btree ("version_image_id");
  CREATE INDEX "_groupes_v_version_version_updated_at_idx" ON "_groupes_v" USING btree ("version_updated_at");
  CREATE INDEX "_groupes_v_version_version_created_at_idx" ON "_groupes_v" USING btree ("version_created_at");
  CREATE INDEX "_groupes_v_version_version__status_idx" ON "_groupes_v" USING btree ("version__status");
  CREATE INDEX "_groupes_v_created_at_idx" ON "_groupes_v" USING btree ("created_at");
  CREATE INDEX "_groupes_v_updated_at_idx" ON "_groupes_v" USING btree ("updated_at");
  CREATE INDEX "_groupes_v_latest_idx" ON "_groupes_v" USING btree ("latest");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_groupes_fk" FOREIGN KEY ("groupes_id") REFERENCES "public"."groupes"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_groupes_id_idx" ON "payload_locked_documents_rels" USING btree ("groupes_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "groupes_documents" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "groupes" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_groupes_v_version_documents" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_groupes_v" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "groupes_documents" CASCADE;
  DROP TABLE "groupes" CASCADE;
  DROP TABLE "_groupes_v_version_documents" CASCADE;
  DROP TABLE "_groupes_v" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_groupes_fk";
  
  DROP INDEX IF EXISTS "groupes_categorie_groupe_idx";
  DROP INDEX IF EXISTS "groupes_ordre_priorite_idx";
  DROP INDEX "payload_locked_documents_rels_groupes_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "groupes_id";
  DROP TYPE "public"."enum_groupes_categorie_groupe";
  DROP TYPE "public"."enum_groupes_statut";
  DROP TYPE "public"."enum_groupes_status";
  DROP TYPE "public"."enum__groupes_v_version_categorie_groupe";
  DROP TYPE "public"."enum__groupes_v_version_statut";
  DROP TYPE "public"."enum__groupes_v_version_status";`)
}
