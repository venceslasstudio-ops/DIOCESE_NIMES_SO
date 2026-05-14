# Runbook Backup / Restore

> Référence : Story 9.5 — Stratégie backup/restore complète.

## Matrice de sauvegarde

| Composant                 | Stratégie primaire           | Stratégie secondaire                     | RPO                        | RTO                               | Rétention                              | Chiffrement                       |
| ------------------------- | ---------------------------- | ---------------------------------------- | -------------------------- | --------------------------------- | -------------------------------------- | --------------------------------- |
| PostgreSQL Supabase       | PITR Supabase                | `pg_dump` quotidien GPG → Storage        | 5 min (PITR) / 24 h (dump) | 1 h (PITR) / 4 h (dump)           | 7-14 j PITR + 30 j dumps + 12 mensuels | TLS + at-rest Supabase + GPG dump |
| Supabase Storage (médias) | Archive TAR quotidienne      | —                                        | 24 h                       | 4 h                               | 7 quotidiens + 4 hebdo + 12 mensuels   | at-rest Supabase + GPG archive    |
| Supabase Auth (users)     | Dump JSON admin API          | Re-création depuis Postgres `auth.users` | 24 h                       | 2 h                               | 30 jours                               | GPG                               |
| Meilisearch (Fly.io)      | Snapshot quotidien story 8.7 | Réindexation depuis Postgres             | 24 h                       | 1 h (snapshot) / 30 min (réindex) | 7 jours snapshots                      | TLS Fly + at-rest                 |
| Cloudflare KV             | Aucune (transient)           | —                                        | N/A                        | Immédiat (vide acceptable)        | N/A                                    | TLS                               |
| Code source               | GitHub                       | Mirror weekly GitLab (optionnel)         | Continu                    | Immédiat                          | Permanent                              | TLS                               |

## Procédure restore PostgreSQL

### Option A — PITR Supabase (recommandé pour corruption récente)

1. Ouvrir le dashboard Supabase → Project Settings → Backups.
2. Vérifier que PITR est actif (plan Pro = 7 jours, Team = 14 jours).
3. Ouvrir un ticket Support Supabase avec :
   - Projet ref (ex: `pwkguejpxaiilzdajlkk`)
   - Timestamp cible (ex: `2026-05-13T14:30:00Z`)
   - Raison : "Restauration PITR après incident"
4. Délai moyen : 1-2 h.
5. Communication : bannière statut sur le site pendant l'indisponibilité.

### Option B — pg_dump externe (si PITR indisponible)

```bash
# 1. Lister les dumps disponibles
pnpm tsx scripts/backup/restore-postgres.ts --date 2026-05-13 --target $DATABASE_URL

# 2. Entrer la passphrase GPG quand demandé.
# 3. Confirmer "yes" pour écraser la base cible.
```

## Procédure restore Storage

```bash
pnpm tsx scripts/backup/restore-storage.ts --date 2026-05-13 --bucket medias --yes
```

## Procédure restore Auth

```bash
pnpm tsx scripts/backup/restore-auth.ts --date 2026-05-13 --target-project-ref pwkguejpxaiilzdajlkk --yes
```

## Plan Supabase actif

- **Plan** : Supabase Pro (ou supérieur selon évolution)
- **PITR** : 7 jours
- **Auto-backups** : quotidiens inclus dans le plan (non chiffrés GPG — ne pas s'y fier seul)

## Chiffrement GPG

- **Clé publique** : `infrastructure/backup/gpg-public.asc` (commitée)
- **Clé privée** : scellée dans 1Password équipe (jamais exportée en clair)
- **Passphrase** : entrée distincte dans 1Password, partagée avec 2 admins
- **Rotation** : annuelle — nouvelle clé + re-chiffrement des N derniers backups

## Crons

| Heure UTC | Job                | Déclencheur                 |
| --------- | ------------------ | --------------------------- |
| 01:00     | Backup PostgreSQL  | GitHub Actions cron         |
| 02:00     | Backup Storage     | Cloudflare cron             |
| 02:00     | Backup Meilisearch | Cloudflare cron (story 8.7) |
| 02:15     | Backup Auth        | Cloudflare cron             |
| 14:30     | Check freshness    | Cloudflare cron             |

## Contact

- Responsable technique : Samy (lead)
- Escalade : équipe diocèse Nîmes Sud-Ouest
