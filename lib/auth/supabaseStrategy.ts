import type { AuthStrategy } from 'payload'

/**
 * Stratégie d'auth Payload qui dérive `req.user` depuis le cookie Supabase.
 * Source d'autorité = Supabase (auth.users via JWT validé). Payload résout
 * ensuite la ligne `utilisateurs` correspondante via `supabase_uid`.
 *
 * IMPORTANT : on évite tout import de `next/headers` au niveau module pour
 * que Payload CLI (generate:types, migrate) puisse charger la config sans
 * Next runtime. Les imports server-only sont effectués paresseusement
 * dans `authenticate`, qui n'est invoqué qu'au runtime HTTP.
 */
export const supabaseAuthStrategy: AuthStrategy = {
  name: 'supabase',
  authenticate: async ({ payload }) => {
    try {
      const { createServerClient } = await import('../supabase/server')
      const supabase = await createServerClient()
      const {
        data: { user: sbUser },
      } = await supabase.auth.getUser()
      if (!sbUser) return { user: null }

      const { docs } = await payload.find({
        collection: 'utilisateurs',
        where: { supabase_uid: { equals: sbUser.id } },
        limit: 1,
        depth: 1,
        overrideAccess: true,
      })

      const user = docs[0]
      if (!user) return { user: null }

      return {
        user: {
          ...user,
          collection: 'utilisateurs',
        },
      }
    } catch (e: unknown) {
      payload.logger.warn(`[supabaseStrategy] ${String(e)}`)
      return { user: null }
    }
  },
}
