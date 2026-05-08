import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload: _payload, req: _req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_moderation_tickets_type" AS ENUM('commentaire', 'annonce');
  CREATE TYPE "public"."enum_moderation_tickets_motif" AS ENUM('inapproprie', 'spam', 'hors_sujet', 'faux_profil', 'autre');
  CREATE TYPE "public"."enum_moderation_tickets_statut" AS ENUM('en_attente', 'en_traitement', 'resolu', 'rejete');
  CREATE TABLE "moderation_tickets" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"type" "enum_moderation_tickets_type" NOT NULL,
  	"target_id" varchar NOT NULL,
  	"motif" "enum_moderation_tickets_motif" NOT NULL,
  	"details" varchar,
  	"signale_par_id" integer NOT NULL,
  	"statut" "enum_moderation_tickets_statut" DEFAULT 'en_attente' NOT NULL,
  	"note_moderateur" varchar,
  	"traite_par_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "audit_logs" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"user_id" varchar NOT NULL,
  	"action" varchar NOT NULL,
  	"target_type" varchar NOT NULL,
  	"target_id" varchar NOT NULL,
  	"payload_diff" jsonb NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "moderation_tickets_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "audit_logs_id" integer;
  ALTER TABLE "moderation_tickets" ADD CONSTRAINT "moderation_tickets_signale_par_id_utilisateurs_id_fk" FOREIGN KEY ("signale_par_id") REFERENCES "public"."utilisateurs"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "moderation_tickets" ADD CONSTRAINT "moderation_tickets_traite_par_id_utilisateurs_id_fk" FOREIGN KEY ("traite_par_id") REFERENCES "public"."utilisateurs"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "moderation_tickets_signale_par_idx" ON "moderation_tickets" USING btree ("signale_par_id");
  CREATE INDEX "moderation_tickets_traite_par_idx" ON "moderation_tickets" USING btree ("traite_par_id");
  CREATE INDEX "moderation_tickets_updated_at_idx" ON "moderation_tickets" USING btree ("updated_at");
  CREATE INDEX "moderation_tickets_created_at_idx" ON "moderation_tickets" USING btree ("created_at");
  CREATE INDEX "audit_logs_updated_at_idx" ON "audit_logs" USING btree ("updated_at");
  CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_moderation_tickets_fk" FOREIGN KEY ("moderation_tickets_id") REFERENCES "public"."moderation_tickets"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_audit_logs_fk" FOREIGN KEY ("audit_logs_id") REFERENCES "public"."audit_logs"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_moderation_tickets_id_idx" ON "payload_locked_documents_rels" USING btree ("moderation_tickets_id");
  CREATE INDEX "payload_locked_documents_rels_audit_logs_id_idx" ON "payload_locked_documents_rels" USING btree ("audit_logs_id");`)
}

export async function down({ db, payload: _payload, req: _req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "moderation_tickets" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "audit_logs" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "moderation_tickets" CASCADE;
  DROP TABLE "audit_logs" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_moderation_tickets_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_audit_logs_fk";
  
  DROP INDEX "payload_locked_documents_rels_moderation_tickets_id_idx";
  DROP INDEX "payload_locked_documents_rels_audit_logs_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "moderation_tickets_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "audit_logs_id";
  DROP TYPE "public"."enum_moderation_tickets_type";
  DROP TYPE "public"."enum_moderation_tickets_motif";
  DROP TYPE "public"."enum_moderation_tickets_statut";`)
}
