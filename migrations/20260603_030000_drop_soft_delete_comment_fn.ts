import { type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

/**
 * Résout le lint Supabase 0029 (authenticated_security_definer_function_executable)
 * sur `public.soft_delete_comment`.
 *
 * Cette fonction SECURITY DEFINER existait pour permettre à un utilisateur de
 * soft-delete son commentaire en contournant la policy RLS « édition 5 min »
 * (comments_update_own_5min). Étant exposée en RPC et appelable par
 * `authenticated`, elle déclenchait le warning.
 *
 * On la supprime : la suppression logique passe désormais par le client admin
 * (service_role, bypass RLS) DANS la server action `softDeleteComment`
 * (app/actions/commentaires.ts), avec le contrôle d'appartenance fait en TS
 * (`user_id = user.id` + `deleted_at IS NULL`) — mêmes garanties, sans fonction
 * SECURITY DEFINER exposée.
 *
 * Le `down` la recrée à l'identique pour réversibilité (au cas où on
 * reviendrait à l'appel RPC).
 */

export async function up({ payload }: MigrateUpArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    DROP FUNCTION IF EXISTS public.soft_delete_comment(uuid);
  `)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    CREATE OR REPLACE FUNCTION public.soft_delete_comment(p_comment_id uuid)
    RETURNS void
    LANGUAGE plpgsql
    SECURITY DEFINER
    SET search_path = public
    AS $$
    BEGIN
      UPDATE annonce_commentaires
         SET deleted_at = now()
       WHERE id = p_comment_id
         AND user_id = auth.uid()
         AND deleted_at IS NULL;

      IF NOT FOUND THEN
        RAISE EXCEPTION 'not_found_or_unauthorized' USING ERRCODE = 'P0001';
      END IF;
    END;
    $$;

    REVOKE EXECUTE ON FUNCTION public.soft_delete_comment(uuid) FROM PUBLIC, anon;
    GRANT EXECUTE ON FUNCTION public.soft_delete_comment(uuid) TO authenticated;
  `)
}
