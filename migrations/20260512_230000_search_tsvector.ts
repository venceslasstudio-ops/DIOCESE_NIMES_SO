import { type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

/**
 * Migration fallback search PostgreSQL (story 8.7).
 * Ajoute une colonne search_tsv (tsvector) + trigger de mise à jour + index GIN sur :
 *   - annonces, homelies, evenements, groupes
 *
 * Note : les colonnes GENERATED ALWAYS AS ne supportent pas to_tsvector (non-IMMUTABLE).
 * On utilise donc des triggers PL/pgSQL pour mettre à jour search_tsv à chaque INSERT/UPDATE.
 */

interface TableSearchConfig {
  table: string
  titleCol: string
  bodyCol: string
  categorieCol: string | null
  extraCols: string[]
}

const TABLE_CONFIGS: TableSearchConfig[] = [
  {
    table: 'annonces',
    titleCol: 'titre',
    bodyCol: 'extrait',
    categorieCol: 'categorie',
    extraCols: ['created_at'],
  },
  {
    table: 'homelies',
    titleCol: 'titre',
    bodyCol: 'transcript',
    categorieCol: null,
    extraCols: ['date'],
  },
  {
    table: 'evenements',
    titleCol: 'titre',
    bodyCol: 'description',
    categorieCol: 'categorie',
    extraCols: ['date_debut'],
  },
  {
    table: 'groupes',
    titleCol: 'nom',
    bodyCol: 'description',
    categorieCol: 'categorie_groupe',
    extraCols: ['created_at'],
  },
]

function buildTsvectorExpr(cfg: TableSearchConfig): string {
  const catPart = cfg.categorieCol
    ? `setweight(to_tsvector('french', coalesce(NEW.${cfg.categorieCol}::text, '')), 'C')`
    : `setweight(to_tsvector('french', ''), 'C')`

  return [
    `setweight(to_tsvector('french', coalesce(NEW.${cfg.titleCol}, '')), 'A')`,
    `setweight(to_tsvector('french', coalesce(NEW.${cfg.bodyCol}::text, '')), 'B')`,
    catPart,
  ].join(' || ')
}

function buildBackfillExpr(cfg: TableSearchConfig): string {
  const catPart = cfg.categorieCol
    ? `setweight(to_tsvector('french', coalesce(${cfg.categorieCol}::text, '')), 'C')`
    : `setweight(to_tsvector('french', ''), 'C')`

  return [
    `setweight(to_tsvector('french', coalesce(${cfg.titleCol}, '')), 'A')`,
    `setweight(to_tsvector('french', coalesce(${cfg.bodyCol}::text, '')), 'B')`,
    catPart,
  ].join(' || ')
}

export async function up({ payload }: MigrateUpArgs): Promise<void> {
  for (const cfg of TABLE_CONFIGS) {
    // 1) Colonne search_tsv plain (pas GENERATED — to_tsvector n'est pas IMMUTABLE)
    await payload.db.drizzle.execute(`
      ALTER TABLE "${cfg.table}"
      ADD COLUMN IF NOT EXISTS search_tsv tsvector;
    `)

    // 2) Fonction trigger dédiée à la table
    const fnName = `tsvector_update_${cfg.table}`
    await payload.db.drizzle.execute(`
      CREATE OR REPLACE FUNCTION ${fnName}()
      RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        NEW.search_tsv := ${buildTsvectorExpr(cfg)};
        RETURN NEW;
      END;
      $$;
    `)

    // 3) Trigger BEFORE INSERT OR UPDATE
    const trigName = `tsvector_trigger_${cfg.table}`
    await payload.db.drizzle.execute(`
      DROP TRIGGER IF EXISTS ${trigName} ON "${cfg.table}";
    `)
    await payload.db.drizzle.execute(`
      CREATE TRIGGER ${trigName}
      BEFORE INSERT OR UPDATE ON "${cfg.table}"
      FOR EACH ROW EXECUTE FUNCTION ${fnName}();
    `)

    // 4) Backfill des lignes existantes
    await payload.db.drizzle.execute(`
      UPDATE "${cfg.table}"
      SET search_tsv = ${buildBackfillExpr(cfg)};
    `)

    // 5) Index GIN
    await payload.db.drizzle.execute(`
      CREATE INDEX IF NOT EXISTS idx_${cfg.table}_search_tsv
      ON "${cfg.table}" USING GIN (search_tsv);
    `)

    // 6) Index pg_trgm sur le titre (recherche approximative)
    await payload.db.drizzle.execute(`
      CREATE EXTENSION IF NOT EXISTS pg_trgm;
      CREATE INDEX IF NOT EXISTS idx_${cfg.table}_title_trgm
      ON "${cfg.table}" USING gin (${cfg.titleCol} gin_trgm_ops);
    `)

    // 7) Index sur colonnes de tri
    for (const col of cfg.extraCols) {
      await payload.db.drizzle.execute(`
        CREATE INDEX IF NOT EXISTS idx_${cfg.table}_${col}
        ON "${cfg.table}" (${col});
      `)
    }
  }
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  for (const cfg of TABLE_CONFIGS) {
    const trigName = `tsvector_trigger_${cfg.table}`
    const fnName = `tsvector_update_${cfg.table}`

    for (const col of cfg.extraCols) {
      await payload.db.drizzle.execute(`
        DROP INDEX IF EXISTS idx_${cfg.table}_${col};
      `)
    }
    await payload.db.drizzle.execute(`
      DROP INDEX IF EXISTS idx_${cfg.table}_title_trgm;
      DROP INDEX IF EXISTS idx_${cfg.table}_search_tsv;
      DROP TRIGGER IF EXISTS ${trigName} ON "${cfg.table}";
      DROP FUNCTION IF EXISTS ${fnName}();
      ALTER TABLE "${cfg.table}" DROP COLUMN IF EXISTS search_tsv;
    `)
  }
}
