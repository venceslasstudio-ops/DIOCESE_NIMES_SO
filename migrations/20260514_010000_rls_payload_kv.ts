import { type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

export async function up({ payload }: MigrateUpArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    -- Activer RLS (deny-all par défaut pour anon / authenticated)
    ALTER TABLE public.payload_kv ENABLE ROW LEVEL SECURITY;

    -- Révoquer les accès PostgREST — table interne Payload uniquement
    REVOKE ALL ON public.payload_kv FROM anon;
    REVOKE ALL ON public.payload_kv FROM authenticated;

    -- Supprimer toute policy permissive qui aurait pu être créée précédemment
    DROP POLICY IF EXISTS "anon_read_payload_kv"   ON public.payload_kv;
    DROP POLICY IF EXISTS "public_read_payload_kv" ON public.payload_kv;
    DROP POLICY IF EXISTS "all_read_payload_kv"    ON public.payload_kv;
  `)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    ALTER TABLE public.payload_kv DISABLE ROW LEVEL SECURITY;
    GRANT SELECT ON public.payload_kv TO anon;
    GRANT SELECT, INSERT, UPDATE, DELETE ON public.payload_kv TO authenticated;
  `)
}
