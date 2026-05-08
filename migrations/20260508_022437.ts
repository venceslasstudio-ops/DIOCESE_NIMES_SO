import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

export async function up({ db, payload: _payload, req: _req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_annonces_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__annonces_v_version_categorie" AS ENUM('annonce', 'evenement', 'besoin', 'offre', 'urgence');
  CREATE TYPE "public"."enum__annonces_v_version_statut" AS ENUM('draft', 'review', 'published', 'archived');
  CREATE TYPE "public"."enum__annonces_v_version_status" AS ENUM('draft', 'published');
  CREATE TABLE "_annonces_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_titre" varchar,
  	"version_slug" varchar,
  	"version_contenu" jsonb,
  	"version_extrait" varchar,
  	"version_paroisse_id" integer,
  	"version_categorie" "enum__annonces_v_version_categorie",
  	"version_statut" "enum__annonces_v_version_statut" DEFAULT 'draft',
  	"version_commentaire_moderation" varchar,
  	"version_published_at" timestamp(3) with time zone,
  	"version_photo_id" integer,
  	"version_lien_externe" varchar,
  	"version_date_expiration" timestamp(3) with time zone,
  	"version_auteur_id" integer,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__annonces_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  ALTER TABLE "annonces" ALTER COLUMN "titre" DROP NOT NULL;
  ALTER TABLE "annonces" ALTER COLUMN "contenu" DROP NOT NULL;
  ALTER TABLE "annonces" ALTER COLUMN "paroisse_id" DROP NOT NULL;
  ALTER TABLE "annonces" ALTER COLUMN "categorie" DROP NOT NULL;
  ALTER TABLE "annonces" ALTER COLUMN "statut" DROP NOT NULL;
  ALTER TABLE "annonces" ADD COLUMN "commentaire_moderation" varchar;
  ALTER TABLE "annonces" ADD COLUMN "published_at" timestamp(3) with time zone;
  ALTER TABLE "annonces" ADD COLUMN "_status" "enum_annonces_status" DEFAULT 'draft';
  ALTER TABLE "_annonces_v" ADD CONSTRAINT "_annonces_v_parent_id_annonces_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."annonces"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_annonces_v" ADD CONSTRAINT "_annonces_v_version_paroisse_id_paroisses_id_fk" FOREIGN KEY ("version_paroisse_id") REFERENCES "public"."paroisses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_annonces_v" ADD CONSTRAINT "_annonces_v_version_photo_id_medias_id_fk" FOREIGN KEY ("version_photo_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_annonces_v" ADD CONSTRAINT "_annonces_v_version_auteur_id_utilisateurs_id_fk" FOREIGN KEY ("version_auteur_id") REFERENCES "public"."utilisateurs"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "_annonces_v_parent_idx" ON "_annonces_v" USING btree ("parent_id");
  CREATE INDEX "_annonces_v_version_version_slug_idx" ON "_annonces_v" USING btree ("version_slug");
  CREATE INDEX "_annonces_v_version_version_paroisse_idx" ON "_annonces_v" USING btree ("version_paroisse_id");
  CREATE INDEX "_annonces_v_version_version_photo_idx" ON "_annonces_v" USING btree ("version_photo_id");
  CREATE INDEX "_annonces_v_version_version_auteur_idx" ON "_annonces_v" USING btree ("version_auteur_id");
  CREATE INDEX "_annonces_v_version_version_updated_at_idx" ON "_annonces_v" USING btree ("version_updated_at");
  CREATE INDEX "_annonces_v_version_version_created_at_idx" ON "_annonces_v" USING btree ("version_created_at");
  CREATE INDEX "_annonces_v_version_version__status_idx" ON "_annonces_v" USING btree ("version__status");
  CREATE INDEX "_annonces_v_created_at_idx" ON "_annonces_v" USING btree ("created_at");
  CREATE INDEX "_annonces_v_updated_at_idx" ON "_annonces_v" USING btree ("updated_at");
  CREATE INDEX "_annonces_v_latest_idx" ON "_annonces_v" USING btree ("latest");
  CREATE INDEX "annonces__status_idx" ON "annonces" USING btree ("_status");`)
}

export async function down({ db, payload: _payload, req: _req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "_annonces_v" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "_annonces_v" CASCADE;
  DROP INDEX "annonces__status_idx";
  ALTER TABLE "annonces" ALTER COLUMN "titre" SET NOT NULL;
  ALTER TABLE "annonces" ALTER COLUMN "contenu" SET NOT NULL;
  ALTER TABLE "annonces" ALTER COLUMN "paroisse_id" SET NOT NULL;
  ALTER TABLE "annonces" ALTER COLUMN "categorie" SET NOT NULL;
  ALTER TABLE "annonces" ALTER COLUMN "statut" SET NOT NULL;
  ALTER TABLE "annonces" DROP COLUMN "commentaire_moderation";
  ALTER TABLE "annonces" DROP COLUMN "published_at";
  ALTER TABLE "annonces" DROP COLUMN "_status";
  DROP TYPE "public"."enum_annonces_status";
  DROP TYPE "public"."enum__annonces_v_version_categorie";
  DROP TYPE "public"."enum__annonces_v_version_statut";
  DROP TYPE "public"."enum__annonces_v_version_status";`)
}
