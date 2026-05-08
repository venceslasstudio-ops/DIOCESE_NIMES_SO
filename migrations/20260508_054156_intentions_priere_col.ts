import { type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

export async function up({ payload: _payload, req: _req }: MigrateUpArgs): Promise<void> {
  // Empty stub to fix typescript error
}

export async function down({ payload: _payload, req: _req }: MigrateDownArgs): Promise<void> {
  // Empty stub
}
