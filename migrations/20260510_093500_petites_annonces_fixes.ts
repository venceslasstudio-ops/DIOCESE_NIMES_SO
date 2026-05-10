import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    -- Supprimer la contrainte FK et l'index sur image_id (champ changé en texte)
    ALTER TABLE "petites_annonces" DROP CONSTRAINT IF EXISTS "petites_annonces_image_id_medias_id_fk";
    DROP INDEX IF EXISTS "petites_annonces_image_idx";
    
    -- Renommer image_id en image et changer le type en varchar (URL)
    ALTER TABLE "petites_annonces" RENAME COLUMN "image_id" TO "image";
    ALTER TABLE "petites_annonces" ALTER COLUMN "image" TYPE varchar USING "image"::varchar;
    
    -- Ajouter le champ badword_detected
    ALTER TABLE "petites_annonces" ADD COLUMN IF NOT EXISTS "badword_detected" boolean DEFAULT false;
    
    -- Ajouter les index manquants demandés dans AC-10
    CREATE INDEX IF NOT EXISTS "petites_annonces_statut_idx" ON "petites_annonces" USING btree ("statut");
    CREATE INDEX IF NOT EXISTS "petites_annonces_paroisse_idx" ON "petites_annonces" USING btree ("paroisse_id");
    CREATE INDEX IF NOT EXISTS "petites_annonces_categorie_idx" ON "petites_annonces" USING btree ("categorie");
    CREATE INDEX IF NOT EXISTS "petites_annonces_date_expiration_idx" ON "petites_annonces" USING btree ("date_expiration");
    CREATE INDEX IF NOT EXISTS "petites_annonces_date_publication_idx" ON "petites_annonces" USING btree ("date_publication");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP INDEX IF EXISTS "petites_annonces_statut_idx";
    DROP INDEX IF EXISTS "petites_annonces_paroisse_idx";
    DROP INDEX IF EXISTS "petites_annonces_categorie_idx";
    DROP INDEX IF EXISTS "petites_annonces_date_expiration_idx";
    DROP INDEX IF EXISTS "petites_annonces_date_publication_idx";
    
    ALTER TABLE "petites_annonces" DROP COLUMN IF EXISTS "badword_detected";
    
    -- Revenir à image_id integer
    ALTER TABLE "petites_annonces" ALTER COLUMN "image" TYPE integer USING "image"::integer;
    ALTER TABLE "petites_annonces" RENAME COLUMN "image" TO "image_id";
    ALTER TABLE "petites_annonces" ADD CONSTRAINT "petites_annonces_image_id_medias_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
    CREATE INDEX "petites_annonces_image_idx" ON "petites_annonces" USING btree ("image_id");
  `)
}
