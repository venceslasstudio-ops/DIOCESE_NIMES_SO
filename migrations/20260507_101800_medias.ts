import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload: _payload, req: _req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_medias_category" AS ENUM('image-annonce', 'image-evenement', 'audio-homelie', 'pdf-groupe', 'photo-paroisse', 'photo-vie-paroisse', 'autre');
  CREATE TABLE "medias" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt" varchar NOT NULL,
  	"caption" varchar,
  	"category" "enum_medias_category" DEFAULT 'autre' NOT NULL,
  	"uploaded_by_id" integer,
  	"uploaded_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric,
  	"sizes_thumbnail_url" varchar,
  	"sizes_thumbnail_width" numeric,
  	"sizes_thumbnail_height" numeric,
  	"sizes_thumbnail_mime_type" varchar,
  	"sizes_thumbnail_filesize" numeric,
  	"sizes_thumbnail_filename" varchar,
  	"sizes_card_url" varchar,
  	"sizes_card_width" numeric,
  	"sizes_card_height" numeric,
  	"sizes_card_mime_type" varchar,
  	"sizes_card_filesize" numeric,
  	"sizes_card_filename" varchar,
  	"sizes_feature_url" varchar,
  	"sizes_feature_width" numeric,
  	"sizes_feature_height" numeric,
  	"sizes_feature_mime_type" varchar,
  	"sizes_feature_filesize" numeric,
  	"sizes_feature_filename" varchar,
  	"sizes_hero_url" varchar,
  	"sizes_hero_width" numeric,
  	"sizes_hero_height" numeric,
  	"sizes_hero_mime_type" varchar,
  	"sizes_hero_filesize" numeric,
  	"sizes_hero_filename" varchar,
  	"sizes_og_url" varchar,
  	"sizes_og_width" numeric,
  	"sizes_og_height" numeric,
  	"sizes_og_mime_type" varchar,
  	"sizes_og_filesize" numeric,
  	"sizes_og_filename" varchar
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "medias_id" integer;
  ALTER TABLE "medias" ADD CONSTRAINT "medias_uploaded_by_id_utilisateurs_id_fk" FOREIGN KEY ("uploaded_by_id") REFERENCES "public"."utilisateurs"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "medias_category_idx" ON "medias" USING btree ("category");
  CREATE INDEX "medias_uploaded_by_idx" ON "medias" USING btree ("uploaded_by_id");
  CREATE INDEX "medias_updated_at_idx" ON "medias" USING btree ("updated_at");
  CREATE INDEX "medias_created_at_idx" ON "medias" USING btree ("created_at");
  CREATE UNIQUE INDEX "medias_filename_idx" ON "medias" USING btree ("filename");
  CREATE INDEX "medias_sizes_thumbnail_sizes_thumbnail_filename_idx" ON "medias" USING btree ("sizes_thumbnail_filename");
  CREATE INDEX "medias_sizes_card_sizes_card_filename_idx" ON "medias" USING btree ("sizes_card_filename");
  CREATE INDEX "medias_sizes_feature_sizes_feature_filename_idx" ON "medias" USING btree ("sizes_feature_filename");
  CREATE INDEX "medias_sizes_hero_sizes_hero_filename_idx" ON "medias" USING btree ("sizes_hero_filename");
  CREATE INDEX "medias_sizes_og_sizes_og_filename_idx" ON "medias" USING btree ("sizes_og_filename");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_medias_fk" FOREIGN KEY ("medias_id") REFERENCES "public"."medias"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_medias_id_idx" ON "payload_locked_documents_rels" USING btree ("medias_id");`)
}

export async function down({ db, payload: _payload, req: _req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "medias" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "medias" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_medias_fk";
  
  DROP INDEX "payload_locked_documents_rels_medias_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "medias_id";
  DROP TYPE "public"."enum_medias_category";`)
}
