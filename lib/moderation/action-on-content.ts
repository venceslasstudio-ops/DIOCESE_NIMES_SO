import type { SupabaseClient } from '@supabase/supabase-js'

export async function hideComment(supabase: SupabaseClient, commentId: string): Promise<void> {
  const { error } = await supabase
    .from('annonce_commentaires')
    .update({ is_hidden: true })
    .eq('id', commentId)

  if (error) throw error
}

export async function softDeleteComment(
  supabase: SupabaseClient,
  commentId: string,
): Promise<void> {
  const { error } = await supabase
    .from('annonce_commentaires')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', commentId)

  if (error) throw error
}
