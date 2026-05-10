import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Story 4.x — fix overbooking inscriptions événement.
 *
 * Le flow `app/actions/inscrire-evenement.ts` fait un check des places puis un
 * INSERT, ce qui n'est pas atomique : sous charge concurrente, plusieurs
 * inscriptions peuvent passer le check avant que l'une d'elles soit persistée.
 *
 * Cette migration ajoute un trigger BEFORE INSERT qui :
 *   1. Verrouille la ligne événement (`SELECT ... FOR UPDATE`) afin de
 *      sérialiser les inserts concurrents pour un même événement.
 *   2. Recompte les places prises (somme adultes+enfants des inscriptions
 *      actives) y compris la nouvelle.
 *   3. Lève une exception SQL `inscriptions_overbooked` si la capacité est
 *      dépassée — l'INSERT est alors annulé.
 *
 * La capacité `evenements.places` à NULL signifie « illimité » : le trigger
 * laisse passer dans ce cas.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE OR REPLACE FUNCTION enforce_inscriptions_capacity()
    RETURNS TRIGGER AS $$
    DECLARE
      capacity NUMERIC;
      booked NUMERIC;
    BEGIN
      -- Pas de check si l'inscription n'est pas active.
      IF NEW.statut IS DISTINCT FROM 'active' THEN
        RETURN NEW;
      END IF;

      -- Lock pessimiste sur l'événement pour sérialiser les inserts concurrents.
      SELECT places INTO capacity
      FROM evenements
      WHERE id = NEW.evenement_id
      FOR UPDATE;

      -- Capacité illimitée ou événement absent (FK gèrera) : on laisse passer.
      IF capacity IS NULL THEN
        RETURN NEW;
      END IF;

      -- Recompte les places déjà prises pour cet événement (active uniquement),
      -- en excluant la ligne courante en cas d'UPDATE.
      SELECT COALESCE(SUM(adultes + COALESCE(enfants, 0)), 0)
      INTO booked
      FROM inscriptions
      WHERE evenement_id = NEW.evenement_id
        AND statut = 'active'
        AND (TG_OP = 'INSERT' OR id <> NEW.id);

      IF booked + NEW.adultes + COALESCE(NEW.enfants, 0) > capacity THEN
        RAISE EXCEPTION 'inscriptions_overbooked: capacite % depassee pour evenement %', capacity, NEW.evenement_id
          USING ERRCODE = 'check_violation';
      END IF;

      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;

    DROP TRIGGER IF EXISTS trg_inscriptions_capacity ON inscriptions;
    CREATE TRIGGER trg_inscriptions_capacity
      BEFORE INSERT OR UPDATE OF statut, adultes, enfants, evenement_id
      ON inscriptions
      FOR EACH ROW
      EXECUTE FUNCTION enforce_inscriptions_capacity();
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP TRIGGER IF EXISTS trg_inscriptions_capacity ON inscriptions;
    DROP FUNCTION IF EXISTS enforce_inscriptions_capacity();
  `)
}
