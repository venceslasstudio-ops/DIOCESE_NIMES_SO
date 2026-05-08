import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload: _payload, req: _req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"default_parish_id" integer,
  	"urgency_phone" varchar DEFAULT '06 08 93 81 07',
  	"urgency_label" varchar DEFAULT 'Veille obsèques',
  	"dpo_contact" varchar DEFAULT 'dpo@diocese-nimes.fr',
  	"diocese_donations_url" varchar DEFAULT 'https://donnons-gard-catholique.fr',
  	"wp_diocese_url" varchar DEFAULT 'https://nimes-catholique.fr',
  	"messes_info_url" varchar,
  	"aelf_fallback_url" varchar DEFAULT 'https://www.aelf.org/office-messe',
  	"enable_maintenance" boolean DEFAULT false,
  	"maintenance_message" jsonb,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "branding" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"logo_main_url" varchar,
  	"logo_footer_url" varchar,
  	"app_icon_svg_url" varchar,
  	"og_default_image_url" varchar,
  	"color_primary_override" varchar,
  	"color_accent_override" varchar,
  	"app_name" varchar DEFAULT 'Paroisse Nîmes Sud-Ouest',
  	"app_short_name" varchar DEFAULT 'Nîmes Sud-Ouest Catho',
  	"meta_description" varchar DEFAULT 'Paroisse Nîmes Sud-Ouest — communauté des 5 paroisses catholiques.',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "legal_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"mentions_legales" jsonb,
  	"mentions_legales_version" varchar DEFAULT '2026-05-07',
  	"cgu" jsonb,
  	"cgu_version" varchar DEFAULT '2026-05-07',
  	"confidentialite" jsonb,
  	"confidentialite_version" varchar DEFAULT '2026-05-07',
  	"require_reacceptance" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "settings" ADD CONSTRAINT "settings_default_parish_id_utilisateurs_id_fk" FOREIGN KEY ("default_parish_id") REFERENCES "public"."utilisateurs"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "settings_default_parish_idx" ON "settings" USING btree ("default_parish_id");`)
}

export async function down({ db, payload: _payload, req: _req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "settings" CASCADE;
  DROP TABLE "branding" CASCADE;
  DROP TABLE "legal_texts" CASCADE;`)
}
