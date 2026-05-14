import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Migration Story 9.7 — Templates légaux (Mentions Légales, CGU, Confidentialité)
 * + 8 champs d'acceptation détaillés sur utilisateurs.
 */

export async function up({ db, payload: _payload, req: _req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    -- ─── Utilisateurs : 8 nouveaux champs d'acceptation ────────────────
    ALTER TABLE "utilisateurs" ADD COLUMN IF NOT EXISTS "cgu_accepted" boolean DEFAULT false;
    ALTER TABLE "utilisateurs" ADD COLUMN IF NOT EXISTS "cgu_accepted_at" timestamp(3) with time zone;
    ALTER TABLE "utilisateurs" ADD COLUMN IF NOT EXISTS "cgu_accepted_version" varchar;
    ALTER TABLE "utilisateurs" ADD COLUMN IF NOT EXISTS "cgu_accepted_ip" varchar(45);
    ALTER TABLE "utilisateurs" ADD COLUMN IF NOT EXISTS "cgu_accepted_user_agent" varchar(512);
    ALTER TABLE "utilisateurs" ADD COLUMN IF NOT EXISTS "conf_accepted" boolean DEFAULT false;
    ALTER TABLE "utilisateurs" ADD COLUMN IF NOT EXISTS "conf_accepted_at" timestamp(3) with time zone;
    ALTER TABLE "utilisateurs" ADD COLUMN IF NOT EXISTS "conf_accepted_version" varchar;
    ALTER TABLE "utilisateurs" ADD COLUMN IF NOT EXISTS "conf_accepted_ip" varchar(45);
    ALTER TABLE "utilisateurs" ADD COLUMN IF NOT EXISTS "conf_accepted_user_agent" varchar(512);

    -- ─── Global : mentions_legales ────────────────────────────────────
    CREATE TABLE IF NOT EXISTS "mentions_legales" (
      "id" serial PRIMARY KEY NOT NULL,
      "version" varchar NOT NULL,
      "entree_en_vigueur" timestamp(3) with time zone NOT NULL,
      "contenu" jsonb,
      "notes_de_version" varchar,
      "derniere_publication_par_id" integer,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS "mentions_legales_historique" (
      "id" serial PRIMARY KEY NOT NULL,
      "_order" integer,
      "_parent_id" integer NOT NULL,
      "version" varchar NOT NULL,
      "entree_en_vigueur" timestamp(3) with time zone NOT NULL,
      "contenu" jsonb,
      "publie_par_id" integer,
      "publie_at" timestamp(3) with time zone NOT NULL
    );

    ALTER TABLE "mentions_legales" ADD CONSTRAINT "mentions_legales_derniere_publication_par_id_fk"
      FOREIGN KEY ("derniere_publication_par_id") REFERENCES "public"."utilisateurs"("id")
      ON DELETE set null ON UPDATE no action;

    ALTER TABLE "mentions_legales_historique" ADD CONSTRAINT "mentions_legales_historique_parent_fk"
      FOREIGN KEY ("_parent_id") REFERENCES "public"."mentions_legales"("id")
      ON DELETE cascade ON UPDATE no action;

    ALTER TABLE "mentions_legales_historique" ADD CONSTRAINT "mentions_legales_historique_publie_par_fk"
      FOREIGN KEY ("publie_par_id") REFERENCES "public"."utilisateurs"("id")
      ON DELETE set null ON UPDATE no action;

    CREATE INDEX "mentions_legales_derniere_publication_par_idx" ON "mentions_legales" USING btree ("derniere_publication_par_id");
    CREATE INDEX "mentions_legales_historique_parent_idx" ON "mentions_legales_historique" USING btree ("_parent_id");
    CREATE INDEX "mentions_legales_historique_order_idx" ON "mentions_legales_historique" USING btree ("_order");

    -- ─── Global : cgu ───────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS "cgu" (
      "id" serial PRIMARY KEY NOT NULL,
      "version" varchar NOT NULL,
      "entree_en_vigueur" timestamp(3) with time zone NOT NULL,
      "contenu" jsonb,
      "notes_de_version" varchar,
      "derniere_publication_par_id" integer,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS "cgu_historique" (
      "id" serial PRIMARY KEY NOT NULL,
      "_order" integer,
      "_parent_id" integer NOT NULL,
      "version" varchar NOT NULL,
      "entree_en_vigueur" timestamp(3) with time zone NOT NULL,
      "contenu" jsonb,
      "publie_par_id" integer,
      "publie_at" timestamp(3) with time zone NOT NULL
    );

    ALTER TABLE "cgu" ADD CONSTRAINT "cgu_derniere_publication_par_id_fk"
      FOREIGN KEY ("derniere_publication_par_id") REFERENCES "public"."utilisateurs"("id")
      ON DELETE set null ON UPDATE no action;

    ALTER TABLE "cgu_historique" ADD CONSTRAINT "cgu_historique_parent_fk"
      FOREIGN KEY ("_parent_id") REFERENCES "public"."cgu"("id")
      ON DELETE cascade ON UPDATE no action;

    ALTER TABLE "cgu_historique" ADD CONSTRAINT "cgu_historique_publie_par_fk"
      FOREIGN KEY ("publie_par_id") REFERENCES "public"."utilisateurs"("id")
      ON DELETE set null ON UPDATE no action;

    CREATE INDEX "cgu_derniere_publication_par_idx" ON "cgu" USING btree ("derniere_publication_par_id");
    CREATE INDEX "cgu_historique_parent_idx" ON "cgu_historique" USING btree ("_parent_id");
    CREATE INDEX "cgu_historique_order_idx" ON "cgu_historique" USING btree ("_order");

    -- ─── Global : confidentialite ─────────────────────────────────────
    CREATE TABLE IF NOT EXISTS "confidentialite" (
      "id" serial PRIMARY KEY NOT NULL,
      "version" varchar NOT NULL,
      "entree_en_vigueur" timestamp(3) with time zone NOT NULL,
      "contenu" jsonb,
      "notes_de_version" varchar,
      "derniere_publication_par_id" integer,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS "confidentialite_historique" (
      "id" serial PRIMARY KEY NOT NULL,
      "_order" integer,
      "_parent_id" integer NOT NULL,
      "version" varchar NOT NULL,
      "entree_en_vigueur" timestamp(3) with time zone NOT NULL,
      "contenu" jsonb,
      "publie_par_id" integer,
      "publie_at" timestamp(3) with time zone NOT NULL
    );

    ALTER TABLE "confidentialite" ADD CONSTRAINT "confidentialite_derniere_publication_par_id_fk"
      FOREIGN KEY ("derniere_publication_par_id") REFERENCES "public"."utilisateurs"("id")
      ON DELETE set null ON UPDATE no action;

    ALTER TABLE "confidentialite_historique" ADD CONSTRAINT "confidentialite_historique_parent_fk"
      FOREIGN KEY ("_parent_id") REFERENCES "public"."confidentialite"("id")
      ON DELETE cascade ON UPDATE no action;

    ALTER TABLE "confidentialite_historique" ADD CONSTRAINT "confidentialite_historique_publie_par_fk"
      FOREIGN KEY ("publie_par_id") REFERENCES "public"."utilisateurs"("id")
      ON DELETE set null ON UPDATE no action;

    CREATE INDEX "confidentialite_derniere_publication_par_idx" ON "confidentialite" USING btree ("derniere_publication_par_id");
    CREATE INDEX "confidentialite_historique_parent_idx" ON "confidentialite_historique" USING btree ("_parent_id");
    CREATE INDEX "confidentialite_historique_order_idx" ON "confidentialite_historique" USING btree ("_order");

    -- ─── Global : legal_revocation_flag ────────────────────────────────
    CREATE TABLE IF NOT EXISTS "legal_revocation_flag" (
      "id" serial PRIMARY KEY NOT NULL,
      "pending_broadcast" boolean DEFAULT false,
      "broadcast_completed" boolean DEFAULT false,
      "target_version" varchar,
      "bumped_at" timestamp(3) with time zone,
      "notes" varchar,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS "legal_revocation_flag_affected_docs" (
      "id" serial PRIMARY KEY NOT NULL,
      "_order" integer,
      "_parent_id" integer NOT NULL,
      "doc" varchar
    );

    ALTER TABLE "legal_revocation_flag_affected_docs" ADD CONSTRAINT "legal_revocation_flag_affected_docs_parent_fk"
      FOREIGN KEY ("_parent_id") REFERENCES "public"."legal_revocation_flag"("id")
      ON DELETE cascade ON UPDATE no action;

    CREATE INDEX "legal_revocation_flag_affected_docs_parent_idx" ON "legal_revocation_flag_affected_docs" USING btree ("_parent_id");
    CREATE INDEX "legal_revocation_flag_affected_docs_order_idx" ON "legal_revocation_flag_affected_docs" USING btree ("_order");
  `)
}

export async function down({ db, payload: _payload, req: _req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "utilisateurs" DROP COLUMN IF EXISTS "cgu_accepted";
    ALTER TABLE "utilisateurs" DROP COLUMN IF EXISTS "cgu_accepted_at";
    ALTER TABLE "utilisateurs" DROP COLUMN IF EXISTS "cgu_accepted_version";
    ALTER TABLE "utilisateurs" DROP COLUMN IF EXISTS "cgu_accepted_ip";
    ALTER TABLE "utilisateurs" DROP COLUMN IF EXISTS "cgu_accepted_user_agent";
    ALTER TABLE "utilisateurs" DROP COLUMN IF EXISTS "conf_accepted";
    ALTER TABLE "utilisateurs" DROP COLUMN IF EXISTS "conf_accepted_at";
    ALTER TABLE "utilisateurs" DROP COLUMN IF EXISTS "conf_accepted_version";
    ALTER TABLE "utilisateurs" DROP COLUMN IF EXISTS "conf_accepted_ip";
    ALTER TABLE "utilisateurs" DROP COLUMN IF EXISTS "conf_accepted_user_agent";

    DROP TABLE IF EXISTS "mentions_legales_historique" CASCADE;
    DROP TABLE IF EXISTS "mentions_legales" CASCADE;
    DROP TABLE IF EXISTS "cgu_historique" CASCADE;
    DROP TABLE IF EXISTS "cgu" CASCADE;
    DROP TABLE IF EXISTS "confidentialite_historique" CASCADE;
    DROP TABLE IF EXISTS "confidentialite" CASCADE;
    DROP TABLE IF EXISTS "legal_revocation_flag_affected_docs" CASCADE;
    DROP TABLE IF EXISTS "legal_revocation_flag" CASCADE;
  `)
}
