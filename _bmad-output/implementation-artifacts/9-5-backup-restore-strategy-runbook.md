# Story 9.5 : Stratégie backup/restore complète (PostgreSQL Supabase + Storage + Auth + Meilisearch) + runbook ops + plan de reprise d'activité

Status: backlog

## Story

En tant que **lead technique responsable de la résilience de la plateforme Paroisse Nîmes Sud-Ouest, qui dois pouvoir restaurer l'intégralité du service en moins de 4 heures après une corruption / suppression accidentelle / panne fournisseur**,
je veux **mettre en place une stratégie de sauvegarde / restauration complète, automatisée, chiffrée, testée mensuellement, couvrant tous les composants stateful (PostgreSQL Supabase, Supabase Storage, Supabase Auth, Meilisearch Fly.io) ainsi qu'un plan de reprise d'activité (DR) documenté scénario par scénario**,
afin de **garantir un RPO ≤ 24 h, un RTO ≤ 4 h, et la conformité RGPD (durée de conservation, propagation des suppressions) tout en évitant toute perte de donnée critique en cas de défaillance Supabase, Cloudflare, Fly.io ou compromission de compte**.

## Contexte et dépendances

- **Pré-requis** :
  - Story 1.1 (bootstrap infra Cloudflare Pages + Supabase).
  - Story 1.3 (Postgres Supabase configuré).
  - Story 1.13 (CI/CD GitHub Actions + secrets).
  - Story 8.7 (Meilisearch Fly.io + backup snapshot quotidien) — **référencée et intégrée ici**, pas dupliquée.
  - Story 6.x (GDPR delete user) — propagation des suppressions à anticiper dans la rétention backups.
- **Couplages** :
  - Story 9.6 (runbook ops global — ce backup/restore en est un chapitre).
  - Story 9.4 (Sentry alerting — alertes échec backup).
  - Toutes les collections Payload (Annonces, Homélies, Évènements, Intentions, Paroisses, Utilisateurs, Médias, AuditLogs, Notifications, Conversations, Messages, VieParoisse, Missions, Groupes).
- **Source de vérité** :
  - Supabase PITR (Point-In-Time Recovery) sur plan Pro+ — fenêtre dépendante du plan.
  - Dumps externes `pg_dump` quotidiens chiffrés GPG, stockés dans Supabase Storage bucket privé `backups`.
  - Dump JSON Supabase Auth users via API admin.
  - Archive ZIP Supabase Storage objects.
  - Snapshot Meilisearch Fly.io (story 8.7).
- **Hors-périmètre** :
  - Backup Cloudflare KV (transient, rate-limit / throttle counters — perte acceptable, documenté).
  - Backup du code source (GitHub déjà SCM-versionné — un mirror weekly facultatif est mentionné mais non requis MVP).
  - Backup Cloudflare Pages build artifacts (régénérables via redeploy).
  - Backup des secrets (procédure de rotation immédiate documentée, pas de "backup" sensible).
  - Réplication multi-région active/active (hors scope MVP).

## Acceptance Criteria

1. **AC-1 — Inventaire et matrice de sauvegarde** :
   - Tableau exhaustif en `docs/runbooks/backup-restore.md` listant chaque composant stateful, sa stratégie, son RPO, son RTO, son lieu de stockage, sa durée de conservation, son responsable.
   - Matrice minimum :

     | Composant | Stratégie primaire | Stratégie secondaire | RPO | RTO | Rétention | Chiffrement |
     |---|---|---|---|---|---|---|
     | PostgreSQL Supabase | PITR Supabase | `pg_dump` quotidien GPG → Storage | 5 min (PITR) / 24 h (dump) | 1 h (PITR) / 4 h (dump) | 7-14 j PITR + 30 j dumps + 12 mensuels | TLS + at-rest Supabase + GPG dump |
     | Supabase Storage (médias) | Archive ZIP quotidienne | — | 24 h | 4 h | 7 quotidiens + 4 hebdo + 12 mensuels | at-rest Supabase + GPG archive |
     | Supabase Auth (users) | Dump JSON admin API | Re-création depuis Postgres `auth.users` | 24 h | 2 h | 30 jours | GPG |
     | Meilisearch (Fly.io) | Snapshot quotidien story 8.7 | Réindexation depuis Postgres | 24 h | 1 h (snapshot) / 30 min (réindex) | 7 jours snapshots | TLS Fly + at-rest |
     | Cloudflare KV | Aucune (transient) | — | N/A | Immédiat (vide acceptable) | N/A | TLS |
     | Code source | GitHub | Mirror weekly GitLab (optionnel) | Continu | Immédiat | Permanent | TLS |

2. **AC-2 — Vérification PITR Supabase** :
   - Documenter le plan Supabase actif (vérifier dashboard).
   - Fenêtre PITR validée et notée (7 j plan Pro, 14 j+ supérieurs).
   - Procédure de demande de restore PITR (ticket Supabase support) documentée step-by-step.
   - Test PITR : 1 restore vers projet preview lors de cette story → capture jointe au PR.

3. **AC-3 — Backup PostgreSQL externe (GitHub Actions cron)** :
   - **Workflow GitHub Actions** `.github/workflows/backup-postgres.yml` :
     - Trigger : `cron: '0 1 * * *'` (1h UTC = 3h Europe/Paris en heure d'été, 2h hiver — accepté).
     - Job runner : `ubuntu-latest`.
     - Steps :
       - Checkout (clé GPG publique).
       - Setup PostgreSQL client 17 (`postgresql-client-17`).
       - `pg_dump` via `DATABASE_URL_BACKUP` (Session Pooler IPv4) → fichier `backup-$(date +%Y-%m-%d).sql`.
       - Compression : `gzip -9`.
       - Chiffrement : `gpg --batch --yes --trust-model always --encrypt --recipient $GPG_RECIPIENT`.
       - Upload Supabase Storage bucket privé `backups/postgres/<YYYY-MM-DD>.sql.gz.gpg` via API S3-compat.
       - Rotation : suppression objets > 30 jours sauf 1er du mois (conservés 12 mois).
       - POST `https://app.paroisse-nimes-sud.fr/api/internal/backup/ack` avec statut → AuditLog `backup.postgres.completed` ou `.failed`.
     - Secrets requis : `DATABASE_URL_BACKUP`, `SUPABASE_STORAGE_S3_KEY`, `SUPABASE_STORAGE_S3_SECRET`, `GPG_RECIPIENT`, `BACKUP_ACK_TOKEN`.
   - Snippet workflow committé :
     ```yaml
     name: Backup PostgreSQL
     on:
       schedule:
         - cron: '0 1 * * *'
       workflow_dispatch:
     jobs:
       backup:
         runs-on: ubuntu-latest
         timeout-minutes: 30
         steps:
           - uses: actions/checkout@v4
           - name: Install pg + gpg
             run: |
               sudo apt-get update
               sudo apt-get install -y postgresql-client-17 gnupg
           - name: Import GPG public key
             run: echo "${{ secrets.GPG_PUBLIC_KEY }}" | gpg --import
           - name: Dump + encrypt + upload
             env:
               DATABASE_URL: ${{ secrets.DATABASE_URL_BACKUP }}
               S3_KEY: ${{ secrets.SUPABASE_STORAGE_S3_KEY }}
               S3_SECRET: ${{ secrets.SUPABASE_STORAGE_S3_SECRET }}
               GPG_RECIPIENT: ${{ secrets.GPG_RECIPIENT }}
             run: bash scripts/backup/postgres-dump.sh
           - name: Ack
             if: always()
             run: |
               curl -X POST https://app.paroisse-nimes-sud.fr/api/internal/backup/ack \
                 -H "Authorization: Bearer ${{ secrets.BACKUP_ACK_TOKEN }}" \
                 -d '{"job":"postgres","status":"${{ job.status }}"}'
     ```

4. **AC-4 — Backup Supabase Storage (Cloudflare cron)** :
   - **Route** `app/api/cron/backup-storage/route.ts` exécutée par cron Cloudflare `0 2 * * *` (2h UTC).
   - Logique :
     - List récursive des buckets (`media`, `pdf`, `avatars`) via Storage API.
     - Pour chaque objet : `GET` binary → ajout à un stream TAR.
     - Gzip + chiffrement GPG (clé publique embarquée — Web Crypto + openpgp.js compatible Workers).
     - Upload archive `backups/storage/<YYYY-MM-DD>.tar.gz.gpg` (taille estimée < 500 MB MVP).
     - Rotation : 7 quotidiens + 4 hebdomadaires (samedi) + 12 mensuels (1er).
     - AuditLog `backup.storage.completed` avec compte d'objets + taille.
   - Pino logs : `backup.storage.start`, `backup.storage.object.indexed`, `backup.storage.archive.uploaded`.

5. **AC-5 — Backup Supabase Auth users** :
   - **Route** `app/api/cron/backup-auth/route.ts` cron `15 2 * * *`.
   - Logique :
     - Paginate `GET /auth/v1/admin/users?page=N&per_page=1000` (clé `SUPABASE_SECRET_KEY`).
     - Sérialise users en JSON.
     - Chiffrement GPG.
     - Upload `backups/auth/<YYYY-MM-DD>.json.gz.gpg`.
     - Rotation 30 jours.
     - AuditLog `backup.auth.completed` (count users).
   - Sensibilité : ce dump contient emails + métadonnées — **strict GPG obligatoire**, accès bucket restreint au rôle `super-admin`.

6. **AC-6 — Backup Meilisearch (référence story 8.7)** :
   - Snapshot quotidien `0 2 * * *` (story 8.7) → bucket `backups/meilisearch/`.
   - Cette story **NE redéfinit PAS** la stratégie Meilisearch — elle la référence et l'intègre dans la matrice DR.
   - Vérifier que le `wrangler.toml` du projet contient bien les triggers de la story 8.7 + ajouts 9.5 (storage + auth).

7. **AC-7 — Chiffrement GPG** :
   - Génération paire de clés RSA 4096 dédiée au backup (`backup@nimes-sud.fr`).
   - Clé publique : commitée dans le repo (`infrastructure/backup/gpg-public.asc`).
   - Clé privée : **scellée dans 1Password équipe**, jamais exportée en clair, jamais déployée.
   - Passphrase clé privée : stockée séparément dans 1Password (entrée distincte), partagée avec 2 admins.
   - Procédure de récupération clé documentée dans `docs/runbooks/backup-restore.md`.
   - Procédure de rotation annuelle clé GPG documentée (nouvelle clé + re-chiffrement N derniers backups).

8. **AC-8 — Scripts de restauration** :
   - `scripts/backup/restore-postgres.ts` :
     - Args : `--date YYYY-MM-DD --target <connection-string>`.
     - Télécharge dump depuis Storage, déchiffre (prompt passphrase), `pg_restore` ou `psql < dump.sql`.
     - Confirmation interactive avant exécution (`--yes` pour CI).
   - `scripts/backup/restore-storage.ts` :
     - Args : `--date YYYY-MM-DD --bucket <bucket> [--prefix <prefix>]`.
     - Télécharge archive, déchiffre, extrait, upload sélectif (préserve les objets plus récents par défaut).
   - `scripts/backup/restore-auth.ts` :
     - Args : `--date YYYY-MM-DD --target-project-ref <ref>`.
     - Recrée les users via `POST /auth/v1/admin/users` (idempotent — skip si email existe déjà).
   - Tous les scripts loggent en Pino structuré + écrivent un rapport `docs/audits/restore-tests/<date>-<job>.md`.

9. **AC-9 — Test restore mensuel automatisé** :
   - **Workflow** `.github/workflows/restore-test.yml` :
     - Cron `0 4 1 * *` (1er du mois, 4h UTC).
     - Crée projet Supabase preview (`pwkguejpxaiilzdajlkk-preview-<mois>`) via Supabase Management API.
     - Exécute `restore-postgres.ts` + `restore-storage.ts` + `restore-auth.ts` sur ce projet.
     - Run smoke test : `pnpm test:smoke -- --env preview` (endpoints `/api/aelf`, `/api/calendar`, login flow basique).
     - Compte un échantillon de tables : `paroisses` ≥ 5, `annonces` > 0, `utilisateurs` > 0.
     - Teardown : suppression projet preview.
     - Publie rapport dans `docs/audits/restore-tests/<YYYY-MM>.md` (commit auto via PR ou artifact).
     - Notifie Slack ops si échec.

10. **AC-10 — Endpoint ACK + dashboard** :
    - Route `app/api/internal/backup/ack/route.ts` (Bearer token) :
      - Reçoit `{ job, status, durationMs?, size?, error? }`.
      - Écrit AuditLog `backup.<job>.<status>`.
      - Si `status=failed` 2 fois consécutivement pour un même job → trigger Sentry alert.
    - Route admin `app/(payload)/admin/backups/page.tsx` (custom Payload view) :
      - Liste les 30 derniers AuditLog `backup.*`.
      - Affiche succès/échec par job, taille, durée.
      - Bouton "Trigger backup manuellement" (super-admin uniquement) → dispatch workflow GitHub via API.

11. **AC-11 — Disaster Recovery Plan** :
    - Fichier `docs/runbooks/disaster-recovery.md` détaillant 5 scénarios :
      - **Scénario A — DB Supabase corrompue (drop accidentel, mauvaise migration)** : restore PITR < 1 h ou dump < 4 h. Communication users via bannière statut.
      - **Scénario B — Supabase Storage indisponible / supprimé** : restore archive ZIP. RTO 4 h. Fallback CDN pour assets publics non critiques.
      - **Scénario C — Compte Cloudflare suspendu** : déploiement secondaire Vercel (procédure documentée — DNS swap < 30 min). Le repo doit rester déployable hors Cloudflare.
      - **Scénario D — Fly.io Meilisearch perdu** : ré-provisioning Fly + restore snapshot story 8.7 OU réindexation Postgres (30 min).
      - **Scénario E — Compromission compte admin (GitHub / Cloudflare / Supabase)** : rotation immédiate de TOUS les secrets (procédure step-by-step + checklist). Audit AuditLog. Notification utilisateurs si données compromises (RGPD 72 h).
    - Chaque scénario inclut : déclencheur, RPO/RTO réel, étapes détaillées, rôles (qui fait quoi), communication, post-mortem template.

12. **AC-12 — RGPD : rétention et propagation suppressions** :
    - Durée de conservation backups : **12 mois max** (au-delà : besoin légal/comptable spécifique à justifier).
    - Quand un user demande effacement (story 6.x — "droit à l'oubli") :
      - Suppression immédiate en base.
      - **Pas de re-traitement des backups existants** (coût prohibitif, accepté légalement).
      - La donnée disparaîtra définitivement à expiration du dernier backup (≤ 12 mois).
      - Documenté explicitement dans la politique de confidentialité + runbook.
      - Pour les requêtes "effacement immédiat absolu" (rare) : procédure manuelle exceptionnelle (déchiffrement → édition → re-chiffrement) documentée mais découragée.

13. **AC-13 — Observabilité backups** :
    - Pino logs structurés sur chaque étape (start, progress, end, error).
    - AuditLogs `backup.<job>.completed|failed` avec metadata (taille, durée, count).
    - Sentry alert "Backup failed 2× consecutive" → email ops.
    - Sentry alert "Backup missing for 36 h" (cron `30 14 * * *` → check dernière ack `< 36 h`).
    - Métriques exportées : `backup.duration_ms`, `backup.size_bytes`, `backup.success_rate_7d`.

14. **AC-14 — Documentation complète** :
    - `docs/runbooks/backup-restore.md` (≥ 400 lignes) : matrice + procédures step-by-step.
    - `docs/runbooks/disaster-recovery.md` (≥ 200 lignes) : 5 scénarios DR.
    - `docs/runbooks/restore-test-procedure.md` : protocole test mensuel + template rapport.
    - `docs/runbooks/secret-rotation.md` : rotation GPG + tokens + clés Supabase / Cloudflare / Fly.
    - **ADR-054 — Stratégie backup multi-tier (Supabase PITR + dumps GitHub Actions chiffrés)**.
    - **ADR-055 — Politique de conservation 12 mois + chiffrement GPG des backups + propagation GDPR**.

15. **AC-15 — Tests automatisés** :
    - `tests/unit/scripts/backup-postgres.test.ts` : mock `pg_dump`, vérifie chaîne commande + upload S3 + chiffrement GPG (mock).
    - `tests/integration/backup-storage.test.ts` : mock Storage API (list + download), vérifie production d'un TAR valide + chiffrement.
    - `tests/unit/api/cron/backup-storage.test.ts` : route renvoie 200 + écrit AuditLog.
    - `tests/unit/api/cron/backup-auth.test.ts` : paginate + dump JSON + AuditLog.
    - `tests/unit/api/internal/backup-ack.test.ts` : auth Bearer + écriture AuditLog + Sentry trigger.
    - Coverage ≥ **80 %** sur `lib/backup/*` et `scripts/backup/*`.
    - Test restore manuel en preview pendant la story → capture jointe PR (cf. AC-2).

## Tasks / Subtasks

- [ ] **Task 1 — Inventaire + matrice + ADRs** (AC #1, #14)
  - [ ] 1.1 Rédiger matrice de sauvegarde dans `docs/runbooks/backup-restore.md`.
  - [ ] 1.2 ADR-054 + ADR-055.
  - [ ] 1.3 Documenter le plan Supabase actif (Pro / Team / Enterprise).
- [ ] **Task 2 — GPG keypair + secret 1Password** (AC #7)
  - [ ] 2.1 Générer keypair RSA 4096 (`gpg --full-generate-key`).
  - [ ] 2.2 Export public key → `infrastructure/backup/gpg-public.asc`.
  - [ ] 2.3 Sceller privée + passphrase dans 1Password équipe.
  - [ ] 2.4 Documenter procédure récupération + rotation annuelle.
- [ ] **Task 3 — Vérification PITR + test restore Supabase** (AC #2)
  - [ ] 3.1 Vérifier plan dashboard Supabase.
  - [ ] 3.2 Test restore PITR vers preview (capture jointe PR).
- [ ] **Task 4 — Backup Postgres (GitHub Actions)** (AC #3)
  - [ ] 4.1 Script `scripts/backup/postgres-dump.sh` (dump + gzip + GPG + upload S3-compat).
  - [ ] 4.2 Workflow `.github/workflows/backup-postgres.yml`.
  - [ ] 4.3 Secrets GitHub : `DATABASE_URL_BACKUP`, `SUPABASE_STORAGE_S3_KEY/SECRET`, `GPG_PUBLIC_KEY`, `GPG_RECIPIENT`, `BACKUP_ACK_TOKEN`.
  - [ ] 4.4 Rotation : 30 j quotidiens + 12 mensuels.
- [ ] **Task 5 — Backup Storage (Cloudflare cron)** (AC #4)
  - [ ] 5.1 Route `app/api/cron/backup-storage/route.ts`.
  - [ ] 5.2 Helper `lib/backup/storage-archive.ts` (list → TAR stream → gzip → GPG via openpgp.js compatible Workers).
  - [ ] 5.3 Upload S3-compat + rotation.
  - [ ] 5.4 Wrangler trigger `0 2 * * *`.
- [ ] **Task 6 — Backup Auth** (AC #5)
  - [ ] 6.1 Route `app/api/cron/backup-auth/route.ts`.
  - [ ] 6.2 Helper `lib/backup/auth-dump.ts` (paginate API admin).
  - [ ] 6.3 Wrangler trigger `15 2 * * *`.
- [ ] **Task 7 — Endpoint ACK + dashboard admin** (AC #10)
  - [ ] 7.1 Route `app/api/internal/backup/ack/route.ts`.
  - [ ] 7.2 Vue admin Payload `backups`.
  - [ ] 7.3 Bouton trigger manuel (dispatch GitHub workflow).
- [ ] **Task 8 — Scripts restore** (AC #8)
  - [ ] 8.1 `scripts/backup/restore-postgres.ts`.
  - [ ] 8.2 `scripts/backup/restore-storage.ts`.
  - [ ] 8.3 `scripts/backup/restore-auth.ts`.
- [ ] **Task 9 — Test restore mensuel automatisé** (AC #9)
  - [ ] 9.1 Workflow `.github/workflows/restore-test.yml`.
  - [ ] 9.2 Création preview project via Supabase Management API.
  - [ ] 9.3 Smoke test + rapport markdown auto-commit.
  - [ ] 9.4 Teardown preview project.
- [ ] **Task 10 — Disaster Recovery plan** (AC #11)
  - [ ] 10.1 `docs/runbooks/disaster-recovery.md` (5 scénarios).
  - [ ] 10.2 Procédure rotation secrets `docs/runbooks/secret-rotation.md`.
- [ ] **Task 11 — Observabilité** (AC #13)
  - [ ] 11.1 Pino logs structurés.
  - [ ] 11.2 Sentry alerts (échec 2× consécutif + missing > 36 h).
  - [ ] 11.3 Cron `30 14 * * *` check freshness.
- [ ] **Task 12 — RGPD / rétention** (AC #12)
  - [ ] 12.1 Documenter politique 12 mois.
  - [ ] 12.2 Procédure effacement exceptionnel.
  - [ ] 12.3 Mettre à jour politique de confidentialité (lien story 9.x).
- [ ] **Task 13 — Tests** (AC #15)
  - [ ] 13.1 Unit + integration (mock pg_dump, mock Storage API, routes cron).
  - [ ] 13.2 Coverage ≥ 80 %.
  - [ ] 13.3 Test restore manuel preview + capture PR.

## Dev Notes

### Pourquoi GitHub Actions pour le dump Postgres et pas Cloudflare Workers ?

- **Workers limitations** : pas de binaire `pg_dump`, pas d'exec, runtime V8 isolé. Impossible de faire un vrai dump complet (>50 MB possible) avec respect schéma + procédures + indexes.
- **GitHub Actions** : runner Linux complet, accès `apt-get install postgresql-client-17`, gpg natif, 30 min timeout largement suffisant, secrets intégrés.
- **Coût** : 2000 min/mois inclus plan free, on consomme ~ 30 min/mois (1 min/jour). Gratuit.
- **Alternative écartée** : Supabase Edge Function (Deno) — pas de `pg_dump` natif, devrait reimplémenter en SQL streaming → fragile.
- **Alternative écartée** : Fly.io scheduler — possible mais ajoute une dépendance pour une tâche que GitHub Actions fait gratis.
- **Décision (ADR-054)** : Postgres dump = GitHub Actions. Storage + Auth = Cloudflare Workers cron (API only, pas besoin de binaires). Meilisearch = Cloudflare cron (déjà fait story 8.7).

### Schéma flux backup quotidien

```
01:00 UTC ─┐
           │  GitHub Actions cron
           │  pg_dump → gzip → GPG → S3-compat Supabase Storage
           │  → POST /api/internal/backup/ack → AuditLog
           ▼
02:00 UTC ─┐
           │  Cloudflare cron → /api/cron/backup-storage
           │  Storage API list → TAR stream → gzip → GPG → S3 → AuditLog
           │
02:00 UTC ─┐  (story 8.7)
           │  /api/cron/search-backup → Meili snapshot → S3
           │
02:15 UTC ─┐
           │  Cloudflare cron → /api/cron/backup-auth
           │  /auth/v1/admin/users paginate → JSON → GPG → S3 → AuditLog
           ▼
14:30 UTC ─┐
           │  Cloudflare cron → check freshness
           │  Si dernière ack > 36 h → Sentry alert
           ▼
1er du mois 04:00 UTC ─┐
                       │  GitHub Actions → restore-test workflow
                       │  Création preview Supabase → restore tous backups → smoke → rapport → teardown
```

### Pourquoi GPG (et pas AES-256 maison) ?

- Standard reconnu, audit facile, gestion clés mature (paire publique/privée).
- Public key déployable dans le repo sans risque (utilisée pour chiffrer uniquement).
- Compatible openpgp.js qui tourne dans Cloudflare Workers (Web Crypto sous-jacent).
- Permet rotation clé sans déchiffrer tous les backups (multi-recipients possible).

### Estimation tailles backups (MVP 5 paroisses)

- **Postgres dump** : ~ 10-50 MB (1k annonces, 200 homélies, 500 événements, 2k users) compressé gzip ~ 5-15 MB.
- **Storage** : médias paroissiaux (PDF, images) — estimation 100-500 MB total après 12 mois.
- **Auth users** : ~ 2k users × 1 KB = ~ 2 MB JSON.
- **Meilisearch snapshot** : ~ 30 MB (story 8.7).
- **Total quotidien** : ~ 200 MB chiffré.
- **Total stockage Storage `backups/`** : ~ 6 GB sur 12 mois (acceptable, < 1 € coût Supabase Storage).

### Project Structure Notes

```
.github/workflows/
  backup-postgres.yml                          (nouveau)
  restore-test.yml                             (nouveau)
app/
  api/cron/backup-storage/route.ts             (nouveau)
  api/cron/backup-auth/route.ts                (nouveau)
  api/internal/backup/ack/route.ts             (nouveau)
  (payload)/admin/backups/page.tsx             (nouveau — vue admin)
lib/backup/
  storage-archive.ts                           (nouveau — TAR + GPG stream)
  auth-dump.ts                                 (nouveau — paginate API admin)
  gpg.ts                                       (nouveau — wrapper openpgp.js)
  s3-upload.ts                                 (nouveau — Supabase Storage S3-compat)
  rotation.ts                                  (nouveau — purge anciens backups)
scripts/backup/
  postgres-dump.sh                             (nouveau — bash, GitHub runner)
  restore-postgres.ts                          (nouveau)
  restore-storage.ts                           (nouveau)
  restore-auth.ts                              (nouveau)
infrastructure/backup/
  gpg-public.asc                               (nouveau — clé publique)
  README.md                                    (nouveau — quick start)
docs/runbooks/
  backup-restore.md                            (nouveau)
  disaster-recovery.md                         (nouveau)
  restore-test-procedure.md                    (nouveau)
  secret-rotation.md                           (nouveau)
docs/decisions/
  ADR-054-backup-strategy.md                   (nouveau)
  ADR-055-backup-retention-encryption.md       (nouveau)
docs/audits/restore-tests/
  README.md                                    (nouveau — index)
wrangler.toml                                  (modifié — crons storage 02h + auth 02h15 + freshness 14h30)
lib/env.ts                                     (modifié — vars backup)
tests/unit/scripts/backup-postgres.test.ts
tests/integration/backup-storage.test.ts
tests/unit/api/cron/backup-storage.test.ts
tests/unit/api/cron/backup-auth.test.ts
tests/unit/api/internal/backup-ack.test.ts
```

### References

- [Supabase PITR docs](https://supabase.com/docs/guides/platform/backups).
- [Supabase Storage S3-compat](https://supabase.com/docs/guides/storage/s3/compatibility).
- [openpgp.js Cloudflare Workers](https://github.com/openpgpjs/openpgpjs).
- [PostgreSQL pg_dump 17](https://www.postgresql.org/docs/17/app-pgdump.html).
- Story 8.7 (Meilisearch backup).
- CLAUDE.md — Supabase online, jamais de Postgres local.

### Library/Framework Requirements

- `openpgp` (^5) — chiffrement compatible Workers.
- `@aws-sdk/client-s3` ou direct fetch S3-compat — upload Supabase Storage.
- `tar-stream` — création TAR en streaming (Workers compatible).
- `pg-format` (côté script restore, pas Workers).

### Testing Requirements

- Vitest unit + integration.
- Mock GPG (validation appel + format output).
- Mock S3 upload (capture body).
- Smoke test restore réel en preview (manuel pendant story, puis cron mensuel).

### Pièges à éviter

- ❌ Ne **PAS** stocker clé GPG privée dans secrets Cloudflare / GitHub (uniquement publique).
- ❌ Ne **PAS** committer de backup réel dans le repo.
- ❌ Ne **PAS** utiliser `pg_dump` via Workers (impossible techniquement).
- ❌ Ne **PAS** oublier de retirer les preview projects après test restore (coût Supabase).
- ❌ Ne **PAS** dépasser 12 mois de rétention (RGPD).
- ⚠️ Vérifier que `DATABASE_URL_BACKUP` utilise le **Session Pooler** (IPv4) car GitHub runners n'ont pas d'IPv6 par défaut.
- ⚠️ La clé publique GPG dans le repo doit être **uniquement chiffrement** (pas signature), pour éviter signature accidentelle de commits.

## Security Requirements

- **Chiffrement** : GPG RSA 4096 obligatoire sur tous les backups exportés (Postgres, Storage, Auth).
- **Clé privée** : 1Password équipe, jamais exportée, passphrase séparée.
- **Bucket `backups`** : privé strict, policy RLS interdisant lecture sauf rôle `super-admin` + service account backup.
- **Tokens** :
  - `BACKUP_ACK_TOKEN` (Bearer route ACK) — généré aléatoire 32 octets, stocké côté Cloudflare + GitHub.
  - `SUPABASE_STORAGE_S3_KEY/SECRET` — scoped au bucket `backups` uniquement.
- **AuditLog** : tout déclenchement / restauration loggé avec identité opérateur.
- **Rotation** : clé GPG annuelle, tokens semestriels, secrets Supabase au moindre soupçon.
- **Procédure compromission** : rotation immédiate de TOUS les secrets, audit complet AuditLog, notification users si fuite (RGPD 72 h).
- **Bandeau dashboard admin** : « Les backups contiennent des données personnelles chiffrées. Ne jamais télécharger en clair hors environnement sécurisé. »

## Performance Budget

- **Durée dump Postgres** : < 5 min (taille MVP).
- **Durée backup Storage** : < 10 min (jusqu'à 500 MB).
- **Durée backup Auth** : < 2 min (paginate ~ 2 pages).
- **Durée backup Meilisearch** : < 1 min (story 8.7).
- **Total fenêtre nuit** : < 20 min entre 1h-2h30 UTC.
- **Durée restore Postgres complet** : < 30 min (dump 15 MB → psql).
- **Durée restore Storage** : < 60 min (taille variable).
- **Durée restore Auth** : < 10 min.
- **RTO total reprise complète** : < 4 h (objectif formel).
- **RPO** : ≤ 24 h hors PITR Postgres (PITR : ≤ 5 min).

## Observability Requirements

- **Pino logs** : `backup.<job>.start`, `backup.<job>.progress`, `backup.<job>.uploaded`, `backup.<job>.error`.
- **AuditLogs** : `backup.postgres.completed|failed`, `backup.storage.completed|failed`, `backup.auth.completed|failed`, `backup.meilisearch.completed|failed`, `restore.<job>.executed`, `gpg.key.rotated`.
- **Sentry alerts** :
  - "Backup <job> failed 2× consecutive" → severity error.
  - "Backup <job> missing > 36h" → severity error.
  - "Restore test failed" → severity warning.
- **Métriques** : `backup.duration_ms`, `backup.size_bytes`, `backup.success_rate_7d`, `restore.duration_ms`.
- **Dashboard admin** : table 30 derniers backups + statut + taille + durée + bouton trigger manuel.
- **Email mensuel ops** : digest auto avec stats + résultat test restore (story 9.6 newsletter ops).

## Quality Gates (Definition of Done)

**Code & Build**
- [ ] `pnpm lint` 0 erreur
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass
- [ ] Workflows GitHub Actions valides (`actionlint`)
- [ ] `wrangler.toml` crons configurés (storage 02h + auth 02h15 + freshness 14h30)

**Tests & Coverage**
- [ ] `pnpm test` 100 % vert
- [ ] Coverage ≥ 80 % sur `lib/backup/*` et `scripts/backup/*`
- [ ] Test restore manuel en preview exécuté (capture jointe PR)

**Ops**
- [ ] Paire GPG générée + publique commitée + privée scellée 1Password
- [ ] Plan Supabase vérifié + PITR documenté
- [ ] Test PITR exécuté + capture jointe
- [ ] Workflow `backup-postgres.yml` testé via `workflow_dispatch` (1 exécution réussie)
- [ ] Cron Cloudflare storage exécuté au moins 1 fois (preview)
- [ ] Cron Cloudflare auth exécuté au moins 1 fois (preview)
- [ ] AuditLogs `backup.*.completed` présents pour les 4 jobs
- [ ] Bucket `backups` créé + RLS configurée
- [ ] Vue admin `/admin/backups` accessible super-admin
- [ ] Sentry alerts configurées et testées (1 alerte de test forcée)

**Sécurité**
- [ ] Clé GPG privée hors déploiement (vérification manuelle)
- [ ] `BACKUP_ACK_TOKEN` rotation procédure documentée
- [ ] RLS bucket `backups` validée (test accès `utilisateur` → 403)
- [ ] Pas de log clair de données sensibles (vérification log sample)

**Documentation**
- [ ] `docs/runbooks/backup-restore.md` complet (matrice + step-by-step)
- [ ] `docs/runbooks/disaster-recovery.md` (5 scénarios)
- [ ] `docs/runbooks/restore-test-procedure.md`
- [ ] `docs/runbooks/secret-rotation.md`
- [ ] ADR-054 + ADR-055
- [ ] Politique de confidentialité mise à jour (rétention 12 mois)

**PR**
- [ ] Capture dashboard `/admin/backups` avec ≥ 1 backup réussi par job
- [ ] Capture logs daily backup (Postgres + Storage + Auth + Meili)
- [ ] Capture restore test réussi (preview)
- [ ] Capture Sentry alert test (forcée)
- [ ] Capture vérification chiffrement (`gpg --list-packets` sur un échantillon)

## Dev Agent Record

### Agent Model Used
_À remplir._

### Debug Log References
_À remplir._

### Completion Notes List
_À remplir._

### File List
_À remplir._

### Review Findings
_À remplir._

## Change Log
- 2026-05-13 : Story créée pour Epic 9 (résilience / ops).
