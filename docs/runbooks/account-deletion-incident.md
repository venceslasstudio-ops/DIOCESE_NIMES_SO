# Runbook — Incident suppression de compte

## Scénario 1 : suppression exécutée par erreur

1. Vérifier le backup quotidien Supabase (rétention 7 j).
2. Restaurer le user `utilisateurs` + `auth.users` depuis le backup d'avant la suppression.
3. Restaurer les médias du bucket `users/<userId>/` depuis le backup Storage si disponible.
4. Prévenir le user par email.

## Scénario 2 : cron bloqué / timeout

1. Vérifier les logs Cloudflare Pages (`account.deletion.execute.error`).
2. Lancer manuellement `POST /api/cron/account-deletion-execute` avec le `CRON_INTERNAL_TOKEN`.
3. Si timeout récurrent : réduire `BATCH_SIZE` dans `app/api/cron/account-deletion-execute/route.ts`.

## Scénario 3 : demande non-confirmée bloquée

1. Chercher le user dans Payload Admin → `pendingDeletionToken != null`.
2. Soit renvoyer l'email de confirmation, soit annuler manuellement en vidant les champs `pendingDeletionAt`, `pendingDeletionToken`.

## Contacts

- Admin technique : contact@nimes-sud.catholique.fr
- Délégué à la protection des données (DPO) : [à définir]
