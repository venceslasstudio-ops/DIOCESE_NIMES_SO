import type { AuthStrategy } from 'payload'

/**
 * Stratégie d'auth Payload qui dérive `req.user` depuis la session Clerk.
 * Source d'autorité = Clerk (userId validé via le middleware Clerk). Payload
 * résout ensuite la ligne `utilisateurs` correspondante (find-or-create).
 *
 * Remplace l'ancienne stratégie Supabase. Imports server-only effectués
 * paresseusement dans `authenticate` pour que Payload CLI (generate:types,
 * migrate) charge la config sans runtime Next.
 */
export const clerkAuthStrategy: AuthStrategy = {
  name: 'clerk',
  authenticate: async ({ payload }) => {
    try {
      const { auth } = await import('@clerk/nextjs/server')
      const { userId } = await auth()
      if (!userId) return { user: null }

      const { resolveClerkUser } = await import('./resolveClerkUser')
      const user = await resolveClerkUser(payload, userId)
      if (!user) return { user: null }

      return {
        user: {
          ...user,
          collection: 'utilisateurs',
        },
      }
    } catch (e: unknown) {
      payload.logger.warn(`[clerkStrategy] ${String(e)}`)
      return { user: null }
    }
  },
}
