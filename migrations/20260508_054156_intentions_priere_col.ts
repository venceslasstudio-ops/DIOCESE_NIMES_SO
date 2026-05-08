import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  // Empty stub to fix typescript error
}

export async function down({ payload, req }: MigrateDownArgs): Promise<void> {
  // Empty stub
}
