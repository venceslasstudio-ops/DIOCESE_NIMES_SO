import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_missions_categoriemission" AS ENUM('eucharistie-malades', 'nettoyage', 'accueil', 'animation-liturgique', 'jardinage', 'aide-administrative', 'transport', 'animation-enfants', 'kermesse', 'informatique', 'autre');
  CREATE TYPE "public"."enum_missions_urgence" AS ENUM('normale', 'urgente');
  CREATE TYPE "public"."enum_missions_statut" AS ENUM('ouverte', 'pourvue', 'annulee', 'terminee');
  CREATE TYPE "public"."enum_missions_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__missions_v_version_categoriemission" AS ENUM('eucharistie-malades', 'nettoyage', 'accueil', 'animation-liturgique', 'jardinage', 'aide-administrative', 'transport', 'animation-enfants', 'kermesse', 'informatique', 'autre');
  CREATE TYPE "public"."enum__missions_v_version_urgence" AS ENUM('normale', 'urgente');
  CREATE TYPE "public"."enum__missions_v_version_statut" AS ENUM('ouverte', 'pourvue', 'annulee', 'terminee');
  CREATE TYPE "public"."enum__missions_v_version_status" AS ENUM('draft', 'published');
  CREATE TABLE "missions_competences" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"competence" varchar
  );
  
  CREATE TABLE "missions" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"titre" varchar,
  	"slug" varchar,
  	"description" jsonb,
  	"paroisse_id" integer,
  	"categoriemission" "enum_missions_categoriemission",
  	"urgence" "enum_missions_urgence" DEFAULT 'normale',
  	"date_debut" timestamp(3) with time zone,
  	"date_fin" timestamp(3) with time zone,
  	"nb_volontaires_min" numeric,
  	"nb_volontaires_max" numeric,
  	"statut" "enum_missions_statut" DEFAULT 'ouverte',
  	"contact_nom" varchar,
  	"notif_push_envoyee" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_missions_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "missions_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"utilisateurs_id" integer
  );
  
  CREATE TABLE "_missions_v_version_competences" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"competence" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_missions_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_titre" varchar,
  	"version_slug" varchar,
  	"version_description" jsonb,
  	"version_paroisse_id" integer,
  	"version_categoriemission" "enum__missions_v_version_categoriemission",
  	"version_urgence" "enum__missions_v_version_urgence" DEFAULT 'normale',
  	"version_date_debut" timestamp(3) with time zone,
  	"version_date_fin" timestamp(3) with time zone,
  	"version_nb_volontaires_min" numeric,
  	"version_nb_volontaires_max" numeric,
  	"version_statut" "enum__missions_v_version_statut" DEFAULT 'ouverte',
  	"version_contact_nom" varchar,
  	"version_notif_push_envoyee" boolean DEFAULT false,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__missions_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "_missions_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"utilisateurs_id" integer
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "missions_id" integer;
  ALTER TABLE "missions_competences" ADD CONSTRAINT "missions_competences_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."missions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "missions" ADD CONSTRAINT "missions_paroisse_id_paroisses_id_fk" FOREIGN KEY ("paroisse_id") REFERENCES "public"."paroisses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "missions_rels" ADD CONSTRAINT "missions_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."missions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "missions_rels" ADD CONSTRAINT "missions_rels_utilisateurs_fk" FOREIGN KEY ("utilisateurs_id") REFERENCES "public"."utilisateurs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_missions_v_version_competences" ADD CONSTRAINT "_missions_v_version_competences_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_missions_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_missions_v" ADD CONSTRAINT "_missions_v_parent_id_missions_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."missions"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_missions_v" ADD CONSTRAINT "_missions_v_version_paroisse_id_paroisses_id_fk" FOREIGN KEY ("version_paroisse_id") REFERENCES "public"."paroisses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_missions_v_rels" ADD CONSTRAINT "_missions_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_missions_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_missions_v_rels" ADD CONSTRAINT "_missions_v_rels_utilisateurs_fk" FOREIGN KEY ("utilisateurs_id") REFERENCES "public"."utilisateurs"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "missions_competences_order_idx" ON "missions_competences" USING btree ("_order");
  CREATE INDEX "missions_competences_parent_id_idx" ON "missions_competences" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "missions_slug_idx" ON "missions" USING btree ("slug");
  CREATE INDEX "missions_paroisse_idx" ON "missions" USING btree ("paroisse_id");
  CREATE INDEX "missions_updated_at_idx" ON "missions" USING btree ("updated_at");
  CREATE INDEX "missions_created_at_idx" ON "missions" USING btree ("created_at");
  CREATE INDEX "missions__status_idx" ON "missions" USING btree ("_status");
  CREATE INDEX "missions_rels_order_idx" ON "missions_rels" USING btree ("order");
  CREATE INDEX "missions_rels_parent_idx" ON "missions_rels" USING btree ("parent_id");
  CREATE INDEX "missions_rels_path_idx" ON "missions_rels" USING btree ("path");
  CREATE INDEX "missions_rels_utilisateurs_id_idx" ON "missions_rels" USING btree ("utilisateurs_id");
  CREATE INDEX "_missions_v_version_competences_order_idx" ON "_missions_v_version_competences" USING btree ("_order");
  CREATE INDEX "_missions_v_version_competences_parent_id_idx" ON "_missions_v_version_competences" USING btree ("_parent_id");
  CREATE INDEX "_missions_v_parent_idx" ON "_missions_v" USING btree ("parent_id");
  CREATE INDEX "_missions_v_version_version_slug_idx" ON "_missions_v" USING btree ("version_slug");
  CREATE INDEX "_missions_v_version_version_paroisse_idx" ON "_missions_v" USING btree ("version_paroisse_id");
  CREATE INDEX "_missions_v_version_version_updated_at_idx" ON "_missions_v" USING btree ("version_updated_at");
  CREATE INDEX "_missions_v_version_version_created_at_idx" ON "_missions_v" USING btree ("version_created_at");
  CREATE INDEX "_missions_v_version_version__status_idx" ON "_missions_v" USING btree ("version__status");
  CREATE INDEX "_missions_v_created_at_idx" ON "_missions_v" USING btree ("created_at");
  CREATE INDEX "_missions_v_updated_at_idx" ON "_missions_v" USING btree ("updated_at");
  CREATE INDEX "_missions_v_latest_idx" ON "_missions_v" USING btree ("latest");
  CREATE INDEX "_missions_v_rels_order_idx" ON "_missions_v_rels" USING btree ("order");
  CREATE INDEX "_missions_v_rels_parent_idx" ON "_missions_v_rels" USING btree ("parent_id");
  CREATE INDEX "_missions_v_rels_path_idx" ON "_missions_v_rels" USING btree ("path");
  CREATE INDEX "_missions_v_rels_utilisateurs_id_idx" ON "_missions_v_rels" USING btree ("utilisateurs_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_missions_fk" FOREIGN KEY ("missions_id") REFERENCES "public"."missions"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_missions_id_idx" ON "payload_locked_documents_rels" USING btree ("missions_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "missions_competences" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "missions" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "missions_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_missions_v_version_competences" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_missions_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_missions_v_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "missions_competences" CASCADE;
  DROP TABLE "missions" CASCADE;
  DROP TABLE "missions_rels" CASCADE;
  DROP TABLE "_missions_v_version_competences" CASCADE;
  DROP TABLE "_missions_v" CASCADE;
  DROP TABLE "_missions_v_rels" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_missions_fk";
  
  DROP INDEX "payload_locked_documents_rels_missions_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "missions_id";
  DROP TYPE "public"."enum_missions_categoriemission";
  DROP TYPE "public"."enum_missions_urgence";
  DROP TYPE "public"."enum_missions_statut";
  DROP TYPE "public"."enum_missions_status";
  DROP TYPE "public"."enum__missions_v_version_categoriemission";
  DROP TYPE "public"."enum__missions_v_version_urgence";
  DROP TYPE "public"."enum__missions_v_version_statut";
  DROP TYPE "public"."enum__missions_v_version_status";`)
}
