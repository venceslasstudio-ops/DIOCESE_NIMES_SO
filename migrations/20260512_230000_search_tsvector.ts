import { type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

/**
 * Migration fallback search PostgreSQL (story 8.7).
 * Ajoute une colonne search_tsv (tsvector) + index GIN sur :
 *   - annonces
 *   - homelies
 *   - evenements
 *   - groupes
 *
 * Chaque table a son propre mapping de colonnes (Payload field names → DB columns).
 * Les colonnes JSONB (contenu, transcript, description) sont castées en texte
 * pour to_tsvector — résultat dégradé mais fonctionnel.
 */

interface TableSearchConfig {
  table: string
  titleCol: string
  bodyCol: string
  categorieCol: string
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
    categorieCol: "''",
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

export async function up({ payload }: MigrateUpArgs): Promise<void> {
  for (const cfg of TABLE_CONFIGS) {
    const catExpr =
      cfg.categorieCol === "''"
        ? "setweight(to_tsvector('french', ''), 'C')"
        : `setweight(to_tsvector('french', coalesce(${cfg.categorieCol}::text, '')), 'C')`

    // Ajouter colonne search_tsv si absente
    await payload.db.drizzle.execute(`
      ALTER TABLE "${cfg.table}"
      ADD COLUMN IF NOT EXISTS search_tsv tsvector
      GENERATED ALWAYS AS (
        setweight(to_tsvector('french', coalesce(${cfg.titleCol}, '')), 'A') ||
        setweight(to_tsvector('french', coalesce(${cfg.bodyCol}::text, '')), 'B') ||
        ${catExpr}
      ) STORED;
    `)

    // Index GIN sur search_tsv
    await payload.db.drizzle.execute(`
      CREATE INDEX IF NOT EXISTS idx_${cfg.table}_search_tsv
      ON "${cfg.table}" USING GIN (search_tsv);
    `)

    // Index pg_trgm sur title (pour recherche approximative)
    await payload.db.drizzle.execute(`
      CREATE INDEX IF NOT EXISTS idx_${cfg.table}_title_trgm
      ON "${cfg.table}" USING gin (${cfg.titleCol} gin_trgm_ops);
    `)

    // Index sur published/timestamp pour le tri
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
    for (const col of cfg.extraCols) {
      await payload.db.drizzle.execute(`
        DROP INDEX IF EXISTS idx_${cfg.table}_${col};
      `)
    }
    await payload.db.drizzle.execute(`
      DROP INDEX IF EXISTS idx_${cfg.table}_title_trgm;
      DROP INDEX IF EXISTS idx_${cfg.table}_search_tsv;
      ALTER TABLE "${cfg.table}" DROP COLUMN IF EXISTS search_tsv;
    `)
  }
}
