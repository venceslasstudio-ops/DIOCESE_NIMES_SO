import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload: _payload, req: _req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_intentions_priere_statut" AS ENUM('pending', 'approved', 'rejected');
  CREATE TABLE "aelf_cache" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"date" varchar NOT NULL,
  	"donnees" jsonb NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "homelies" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"titre" varchar NOT NULL,
  	"slug" varchar,
  	"pretre" varchar NOT NULL,
  	"paroisse_id" integer NOT NULL,
  	"date" timestamp(3) with time zone NOT NULL,
  	"audio_id" integer NOT NULL,
  	"transcript" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "intentions_priere" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"texte" varchar NOT NULL,
  	"anonyme" boolean DEFAULT true,
  	"prenom" varchar,
  	"statut" "enum_intentions_priere_statut" DEFAULT 'pending' NOT NULL,
  	"flagged_for_moderation" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "aelf_cache_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "homelies_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "intentions_priere_id" integer;
  ALTER TABLE "homelies" ADD CONSTRAINT "homelies_paroisse_id_paroisses_id_fk" FOREIGN KEY ("paroisse_id") REFERENCES "public"."paroisses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "homelies" ADD CONSTRAINT "homelies_audio_id_medias_id_fk" FOREIGN KEY ("audio_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  CREATE UNIQUE INDEX "aelf_cache_date_idx" ON "aelf_cache" USING btree ("date");
  CREATE INDEX "aelf_cache_updated_at_idx" ON "aelf_cache" USING btree ("updated_at");
  CREATE INDEX "aelf_cache_created_at_idx" ON "aelf_cache" USING btree ("created_at");
  CREATE UNIQUE INDEX "homelies_slug_idx" ON "homelies" USING btree ("slug");
  CREATE INDEX "homelies_paroisse_idx" ON "homelies" USING btree ("paroisse_id");
  CREATE INDEX "homelies_date_idx" ON "homelies" USING btree ("date");
  CREATE INDEX "homelies_audio_idx" ON "homelies" USING btree ("audio_id");
  CREATE INDEX "homelies_updated_at_idx" ON "homelies" USING btree ("updated_at");
  CREATE INDEX "homelies_created_at_idx" ON "homelies" USING btree ("created_at");
  CREATE INDEX "intentions_priere_statut_idx" ON "intentions_priere" USING btree ("statut");
  CREATE INDEX "intentions_priere_updated_at_idx" ON "intentions_priere" USING btree ("updated_at");
  CREATE INDEX "intentions_priere_created_at_idx" ON "intentions_priere" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_aelf_cache_fk" FOREIGN KEY ("aelf_cache_id") REFERENCES "public"."aelf_cache"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_homelies_fk" FOREIGN KEY ("homelies_id") REFERENCES "public"."homelies"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_intentions_priere_fk" FOREIGN KEY ("intentions_priere_id") REFERENCES "public"."intentions_priere"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "moderation_tickets_target_id_idx" ON "moderation_tickets" USING btree ("target_id");
  CREATE INDEX "payload_locked_documents_rels_aelf_cache_id_idx" ON "payload_locked_documents_rels" USING btree ("aelf_cache_id");
  CREATE INDEX "payload_locked_documents_rels_homelies_id_idx" ON "payload_locked_documents_rels" USING btree ("homelies_id");
  CREATE INDEX "payload_locked_documents_rels_intentions_priere_id_idx" ON "payload_locked_documents_rels" USING btree ("intentions_priere_id");`)
}

export async function down({ db, payload: _payload, req: _req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "aelf_cache" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "homelies" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "intentions_priere" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "aelf_cache" CASCADE;
  DROP TABLE "homelies" CASCADE;
  DROP TABLE "intentions_priere" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_aelf_cache_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_homelies_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_intentions_priere_fk";
  
  DROP INDEX "moderation_tickets_target_id_idx";
  DROP INDEX "payload_locked_documents_rels_aelf_cache_id_idx";
  DROP INDEX "payload_locked_documents_rels_homelies_id_idx";
  DROP INDEX "payload_locked_documents_rels_intentions_priere_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "aelf_cache_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "homelies_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "intentions_priere_id";
  DROP TYPE "public"."enum_intentions_priere_statut";`)
}
