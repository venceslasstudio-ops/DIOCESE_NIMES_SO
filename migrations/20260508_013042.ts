import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_vie_paroisse_type" AS ENUM('deces', 'mariage', 'bapteme');
  CREATE TYPE "public"."enum_vie_paroisse_statut" AS ENUM('draft', 'published');
  CREATE TABLE "vie_paroisse" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"type" "enum_vie_paroisse_type" NOT NULL,
  	"nom_principal" varchar NOT NULL,
  	"nom_secondaire" varchar,
  	"date_evenement" timestamp(3) with time zone NOT NULL,
  	"paroisse_id" integer NOT NULL,
  	"pretre_id" integer,
  	"description" jsonb,
  	"photo_id" integer,
  	"consentement_photo" boolean DEFAULT false,
  	"consentement_publication" boolean DEFAULT true,
  	"statut" "enum_vie_paroisse_statut" DEFAULT 'draft' NOT NULL,
  	"slug" varchar,
  	"commentaires_internes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "vie_paroisse_id" integer;
  ALTER TABLE "vie_paroisse" ADD CONSTRAINT "vie_paroisse_paroisse_id_paroisses_id_fk" FOREIGN KEY ("paroisse_id") REFERENCES "public"."paroisses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "vie_paroisse" ADD CONSTRAINT "vie_paroisse_pretre_id_utilisateurs_id_fk" FOREIGN KEY ("pretre_id") REFERENCES "public"."utilisateurs"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "vie_paroisse" ADD CONSTRAINT "vie_paroisse_photo_id_medias_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "vie_paroisse_paroisse_idx" ON "vie_paroisse" USING btree ("paroisse_id");
  CREATE INDEX "vie_paroisse_pretre_idx" ON "vie_paroisse" USING btree ("pretre_id");
  CREATE INDEX "vie_paroisse_photo_idx" ON "vie_paroisse" USING btree ("photo_id");
  CREATE UNIQUE INDEX "vie_paroisse_slug_idx" ON "vie_paroisse" USING btree ("slug");
  CREATE INDEX "vie_paroisse_updated_at_idx" ON "vie_paroisse" USING btree ("updated_at");
  CREATE INDEX "vie_paroisse_created_at_idx" ON "vie_paroisse" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_vie_paroisse_fk" FOREIGN KEY ("vie_paroisse_id") REFERENCES "public"."vie_paroisse"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_vie_paroisse_id_idx" ON "payload_locked_documents_rels" USING btree ("vie_paroisse_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  DROP TABLE IF EXISTS "vie_paroisse" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "vie_paroisse_id";
  DROP TYPE IF EXISTS "public"."enum_vie_paroisse_type";
  DROP TYPE IF EXISTS "public"."enum_vie_paroisse_statut";`)
}
