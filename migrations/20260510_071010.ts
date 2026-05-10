import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_petites_annonces_categorie" AS ENUM('don', 'vente', 'recherche', 'service', 'covoiturage', 'colocation-temporaire', 'aide-bricolage', 'autre');
  CREATE TYPE "public"."enum_petites_annonces_statut" AS ENUM('en_attente', 'publiee', 'rejetee', 'expiree', 'retiree_auteur', 'retiree_moderation');
  CREATE TABLE "petites_annonces" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"titre" varchar NOT NULL,
  	"slug" varchar,
  	"description" varchar NOT NULL,
  	"categorie" "enum_petites_annonces_categorie" NOT NULL,
  	"prix" numeric,
  	"paroisse_id" integer NOT NULL,
  	"auteur_id" integer,
  	"image_id" integer,
  	"date_expiration" timestamp(3) with time zone NOT NULL,
  	"date_publication" timestamp(3) with time zone,
  	"statut" "enum_petites_annonces_statut" DEFAULT 'en_attente' NOT NULL,
  	"raison_rejet" varchar,
  	"nb_signalements" numeric DEFAULT 0,
  	"premiere_annonce" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "petites_annonces_id" integer;
  ALTER TABLE "petites_annonces" ADD CONSTRAINT "petites_annonces_paroisse_id_paroisses_id_fk" FOREIGN KEY ("paroisse_id") REFERENCES "public"."paroisses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "petites_annonces" ADD CONSTRAINT "petites_annonces_auteur_id_utilisateurs_id_fk" FOREIGN KEY ("auteur_id") REFERENCES "public"."utilisateurs"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "petites_annonces" ADD CONSTRAINT "petites_annonces_image_id_medias_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  CREATE UNIQUE INDEX "petites_annonces_slug_idx" ON "petites_annonces" USING btree ("slug");
  CREATE INDEX "petites_annonces_paroisse_idx" ON "petites_annonces" USING btree ("paroisse_id");
  CREATE INDEX "petites_annonces_auteur_idx" ON "petites_annonces" USING btree ("auteur_id");
  CREATE INDEX "petites_annonces_image_idx" ON "petites_annonces" USING btree ("image_id");
  CREATE INDEX "petites_annonces_updated_at_idx" ON "petites_annonces" USING btree ("updated_at");
  CREATE INDEX "petites_annonces_created_at_idx" ON "petites_annonces" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_petites_annonces_fk" FOREIGN KEY ("petites_annonces_id") REFERENCES "public"."petites_annonces"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "missions_urgence_idx" ON "missions" USING btree ("urgence");
  CREATE INDEX "missions_date_debut_idx" ON "missions" USING btree ("date_debut");
  CREATE INDEX "missions_statut_idx" ON "missions" USING btree ("statut");
  CREATE INDEX "_missions_v_version_version_urgence_idx" ON "_missions_v" USING btree ("version_urgence");
  CREATE INDEX "_missions_v_version_version_date_debut_idx" ON "_missions_v" USING btree ("version_date_debut");
  CREATE INDEX "_missions_v_version_version_statut_idx" ON "_missions_v" USING btree ("version_statut");
  CREATE INDEX "payload_locked_documents_rels_petites_annonces_id_idx" ON "payload_locked_documents_rels" USING btree ("petites_annonces_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "petites_annonces" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "petites_annonces" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_petites_annonces_fk";
  
  DROP INDEX "missions_urgence_idx";
  DROP INDEX "missions_date_debut_idx";
  DROP INDEX "missions_statut_idx";
  DROP INDEX "_missions_v_version_version_urgence_idx";
  DROP INDEX "_missions_v_version_version_date_debut_idx";
  DROP INDEX "_missions_v_version_version_statut_idx";
  DROP INDEX "payload_locked_documents_rels_petites_annonces_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "petites_annonces_id";
  DROP TYPE "public"."enum_petites_annonces_categorie";
  DROP TYPE "public"."enum_petites_annonces_statut";`)
}
