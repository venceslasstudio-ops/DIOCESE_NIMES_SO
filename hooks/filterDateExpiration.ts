// Filtre les annonces expirées pour les requêtes publiques (non authentifiées).
// Appliqué uniquement sur l'opération `find` — les requêtes authentifiées voient
// tout (admin, modérateur, auteur peuvent gérer leurs annonces expirées).

export function filterDateExpiration(hookArgs: {
  operation: string
  req: { user: unknown }
  args: Record<string, unknown>
}): Record<string, unknown> {
  if (hookArgs.operation !== 'find') return hookArgs.args
  if (hookArgs.req.user) return hookArgs.args

  const now = new Date().toISOString()
  return {
    ...hookArgs.args,
    where: {
      and: [
        hookArgs.args.where ?? {},
        {
          or: [{ dateExpiration: { exists: false } }, { dateExpiration: { greater_than: now } }],
        },
      ],
    },
  }
}
