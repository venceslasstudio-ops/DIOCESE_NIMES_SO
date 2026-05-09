import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_inscriptions_statut" AS ENUM('active', 'annulee');
  CREATE TABLE "inscriptions" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"evenement_id" integer NOT NULL,
  	"utilisateur_id" integer NOT NULL,
  	"adultes" numeric NOT NULL,
  	"enfants" numeric DEFAULT 0,
  	"statut" "enum_inscriptions_statut" DEFAULT 'active',
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "inscriptions_id" integer;
  ALTER TABLE "inscriptions" ADD CONSTRAINT "inscriptions_evenement_id_evenements_id_fk" FOREIGN KEY ("evenement_id") REFERENCES "public"."evenements"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "inscriptions" ADD CONSTRAINT "inscriptions_utilisateur_id_utilisateurs_id_fk" FOREIGN KEY ("utilisateur_id") REFERENCES "public"."utilisateurs"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "inscriptions_evenement_idx" ON "inscriptions" USING btree ("evenement_id");
  CREATE INDEX "inscriptions_utilisateur_idx" ON "inscriptions" USING btree ("utilisateur_id");
  CREATE INDEX "inscriptions_statut_idx" ON "inscriptions" USING btree ("statut");
  CREATE INDEX "inscriptions_updated_at_idx" ON "inscriptions" USING btree ("updated_at");
  CREATE INDEX "inscriptions_created_at_idx" ON "inscriptions" USING btree ("created_at");
  CREATE INDEX "inscriptions_evenement_utilisateur_statut_idx" ON "inscriptions" USING btree ("evenement_id", "utilisateur_id", "statut");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_inscriptions_fk" FOREIGN KEY ("inscriptions_id") REFERENCES "public"."inscriptions"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_inscriptions_id_idx" ON "payload_locked_documents_rels" USING btree ("inscriptions_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "inscriptions" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "inscriptions" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_inscriptions_fk";
  
  DROP INDEX "payload_locked_documents_rels_inscriptions_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "inscriptions_id";
  DROP TYPE "public"."enum_inscriptions_statut";`)
}
