import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  // Table digest_deliveries
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS digest_deliveries (
      id          serial PRIMARY KEY,
      run_id      integer NOT NULL REFERENCES digest_runs(id) ON DELETE CASCADE,
      user_id     integer NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
      message_id  text    NOT NULL UNIQUE,
      status      text    NOT NULL DEFAULT 'sent',
      sent_at     timestamp with time zone NOT NULL,
      delivered_at timestamp with time zone,
      opened_at   timestamp with time zone,
      clicked_at  timestamp with time zone,
      bounced_at  timestamp with time zone,
      updated_at  timestamp with time zone NOT NULL DEFAULT now(),
      created_at  timestamp with time zone NOT NULL DEFAULT now()
    );
  `)

  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_digest_deliveries_run_id   ON digest_deliveries(run_id);
    CREATE INDEX IF NOT EXISTS idx_digest_deliveries_user_id  ON digest_deliveries(user_id);
    CREATE INDEX IF NOT EXISTS idx_digest_deliveries_message_id ON digest_deliveries(message_id);
    CREATE INDEX IF NOT EXISTS idx_digest_deliveries_status   ON digest_deliveries(status);
  `)

  // errorSummary on digest_runs
  await db.execute(sql`
    ALTER TABLE digest_runs ADD COLUMN IF NOT EXISTS error_summary jsonb;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP TABLE IF EXISTS digest_deliveries;
  `)
  await db.execute(sql`
    ALTER TABLE digest_runs DROP COLUMN IF EXISTS error_summary;
  `)
}
