# Runbook — Rotation des secrets

> Document produit par story 9.4

## Calendrier

| Secret                                   | Création   | Prochaine rotation | Cadence | Responsable | Impact rotation                          | Script                                        |
| ---------------------------------------- | ---------- | ------------------ | ------- | ----------- | ---------------------------------------- | --------------------------------------------- |
| `SUPABASE_SECRET_KEY`                    | 2026-01-15 | 2027-01-15         | 12 mois | lead tech   | aucun                                    | `scripts/security/rotate-supabase-keys.ts`    |
| `SUPABASE_PUBLISHABLE_KEY`               | 2026-01-15 | 2027-01-15         | 12 mois | lead tech   | aucun                                    | idem                                          |
| `PAYLOAD_SECRET`                         | 2026-01-15 | 2028-01-15         | 24 mois | lead tech   | **invalide sessions admin** — coordonner | `scripts/security/rotate-payload-secret.ts`   |
| `RESEND_API_KEY`                         | 2026-02-01 | 2027-02-01         | 12 mois | lead tech   | aucun si rotation gracieuse              | `scripts/security/rotate-resend-key.ts`       |
| `VAPID_PUBLIC_KEY` + `VAPID_PRIVATE_KEY` | 2026-02-01 | 2028-02-01         | 24 mois | lead tech   | **invalide subs push** — comms 7 j avant | `scripts/security/rotate-vapid.ts`            |
| `SENTRY_AUTH_TOKEN`                      | 2026-02-15 | 2027-02-15         | 12 mois | lead tech   | aucun                                    | `scripts/security/rotate-sentry-token.ts`     |
| `MEILI_ADMIN_KEY`                        | 2026-05-12 | 2026-11-12         | 6 mois  | lead tech   | reindex au besoin                        | `scripts/search/rotate-tokens.ts` (story 8.7) |
| `MEILI_SEARCH_KEY`                       | 2026-05-12 | 2027-05-12         | 12 mois | lead tech   | aucun                                    | idem                                          |
| `CLOUDFLARE_API_TOKEN`                   | 2026-01-15 | 2027-01-15         | 12 mois | lead tech   | aucun si rotation gracieuse              | `scripts/security/rotate-cloudflare-token.ts` |
| `LOGTAIL_TOKEN`                          | 2026-02-15 | 2027-02-15         | 12 mois | lead tech   | aucun                                    | manuel (dashboard)                            |
| `S3_SECRET_ACCESS_KEY`                   | 2026-01-15 | 2027-01-15         | 12 mois | lead tech   | aucun                                    | `scripts/security/rotate-s3-keys.ts`          |
| `DATABASE_URL` (mot de passe)            | 2026-01-15 | 2027-01-15         | 12 mois | lead tech   | redeploy requis                          | `scripts/security/rotate-db-password.ts`      |

## Procédure générale

1. **Préparation** : vérifier la date de rotation dans ce fichier.
2. **Exécution** : lancer le script dédié (ou procédure manuelle pour LOGTAIL).
3. **Vérification** : s'assurer que l'application fonctionne (smoke tests).
4. **Mise à jour** : mettre à jour la date "Prochaine rotation" dans ce fichier.
5. **Reminder** : exécuter `scripts/security/schedule-next-rotation.ts` pour créer une issue GitHub.

## Procédure Payload Secret

1. Avertir l'équipe admin : maintenance 5 min.
2. Générer nouveau secret (`openssl rand -hex 32`).
3. Mettre à jour dans Cloudflare Pages → Environment Variables.
4. Redeploy immédiat.
5. Tous les admins doivent se reconnecter.

## Procédure VAPID Keys

1. Comms 7 j avant via newsletter + push in-app.
2. Générer nouvelle paire VAPID.
3. Déployer.
4. Ré-abonnement automatique : le service worker récupère la nouvelle clé publique au prochain visit.
