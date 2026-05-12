import { type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

/**
 * Ajoute les valeurs 'messe-speciale' et 'annulation-messe'
 * à l'enum enum_evenements_categorie (ajoutées en story 7.2).
 * ALTER TYPE ... ADD VALUE ne supporte pas IF NOT EXISTS avant PG 9.1,
 * mais Supabase tourne sur PG 17 — on utilise DO $$ ... $$ pour idempotence.
 */
export async function up({ payload }: MigrateUpArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_enum
        WHERE enumlabel = 'messe-speciale'
          AND enumtypid = 'enum_evenements_categorie'::regtype
      ) THEN
        ALTER TYPE enum_evenements_categorie ADD VALUE 'messe-speciale';
      END IF;

      IF NOT EXISTS (
        SELECT 1 FROM pg_enum
        WHERE enumlabel = 'annulation-messe'
          AND enumtypid = 'enum_evenements_categorie'::regtype
      ) THEN
        ALTER TYPE enum_evenements_categorie ADD VALUE 'annulation-messe';
      END IF;
    END
    $$;
  `)
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  // PostgreSQL ne permet pas de supprimer des valeurs d'enum sans DROP/RECREATE.
  // En cas de rollback, supprimer manuellement les événements utilisant ces valeurs
  // puis DROP TYPE + RECREATE sans ces valeurs.
}
