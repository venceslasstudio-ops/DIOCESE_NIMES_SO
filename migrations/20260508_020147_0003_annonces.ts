import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

export async function up({ db, payload: _payload, req: _req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_annonces_categorie" AS ENUM('annonce', 'evenement', 'besoin', 'offre', 'urgence');
  CREATE TYPE "public"."enum_annonces_statut" AS ENUM('draft', 'review', 'published', 'archived');
  CREATE TABLE "annonces" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"titre" varchar NOT NULL,
  	"slug" varchar,
  	"contenu" jsonb NOT NULL,
  	"extrait" varchar,
  	"paroisse_id" integer NOT NULL,
  	"categorie" "enum_annonces_categorie" NOT NULL,
  	"statut" "enum_annonces_statut" DEFAULT 'draft' NOT NULL,
  	"photo_id" integer,
  	"lien_externe" varchar,
  	"date_expiration" timestamp(3) with time zone,
  	"auteur_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "annonces_id" integer;
  ALTER TABLE "annonces" ADD CONSTRAINT "annonces_paroisse_id_paroisses_id_fk" FOREIGN KEY ("paroisse_id") REFERENCES "public"."paroisses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "annonces" ADD CONSTRAINT "annonces_photo_id_medias_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "annonces" ADD CONSTRAINT "annonces_auteur_id_utilisateurs_id_fk" FOREIGN KEY ("auteur_id") REFERENCES "public"."utilisateurs"("id") ON DELETE set null ON UPDATE no action;
  CREATE UNIQUE INDEX "annonces_slug_idx" ON "annonces" USING btree ("slug");
  CREATE INDEX "annonces_paroisse_idx" ON "annonces" USING btree ("paroisse_id");
  CREATE INDEX "annonces_photo_idx" ON "annonces" USING btree ("photo_id");
  CREATE INDEX "annonces_auteur_idx" ON "annonces" USING btree ("auteur_id");
  CREATE INDEX "annonces_updated_at_idx" ON "annonces" USING btree ("updated_at");
  CREATE INDEX "annonces_created_at_idx" ON "annonces" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_annonces_fk" FOREIGN KEY ("annonces_id") REFERENCES "public"."annonces"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_annonces_id_idx" ON "payload_locked_documents_rels" USING btree ("annonces_id");`)
}

export async function down({ db, payload: _payload, req: _req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "annonces" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "annonces" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_annonces_fk";
  
  DROP INDEX "payload_locked_documents_rels_annonces_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "annonces_id";
  DROP TYPE "public"."enum_annonces_categorie";
  DROP TYPE "public"."enum_annonces_statut";`)
}
