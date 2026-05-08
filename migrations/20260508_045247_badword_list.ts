import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload: _payload, req: _req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "bad_word_list_mots" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"mot" varchar NOT NULL
  );
  
  CREATE TABLE "bad_word_list" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"actif" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "bad_word_list_mots" ADD CONSTRAINT "bad_word_list_mots_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."bad_word_list"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "bad_word_list_mots_order_idx" ON "bad_word_list_mots" USING btree ("_order");
  CREATE INDEX "bad_word_list_mots_parent_id_idx" ON "bad_word_list_mots" USING btree ("_parent_id");`)
}

export async function down({ db, payload: _payload, req: _req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "bad_word_list_mots" CASCADE;
  DROP TABLE "bad_word_list" CASCADE;`)
}
