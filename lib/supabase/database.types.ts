/**
 * Stub des types Supabase. Pour générer la version réelle :
 *   1) `pnpm dlx supabase login` (interactif, une fois)
 *   2) `pnpm supabase:types`
 *
 * (le script `supabase:types` du package.json appelle
 *  `supabase gen types typescript --project-id pwkguejpxaiilzdajlkk`)
 *
 * Sans Docker, la génération `--db-url` n'est pas dispo. La génération
 * `--project-id` nécessite un access token (login). Tant que le token
 * n'est pas configuré, ce stub suffit : nos clients Supabase typent
 * `Database` mais nous n'utilisons pas encore les helpers `from('table')`
 * — la collection `utilisateurs` est manipulée côté Payload, pas via
 * supabase-js.
 */
export type Json = string | number | boolean | null | { [key: string]: Json } | Json[]

export interface Database {
  public: {
    Tables: Record<string, never>
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
