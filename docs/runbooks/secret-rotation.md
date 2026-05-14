# Procédure de rotation des secrets

> Référence : Story 9.5 — Scénario E (compromission) + maintenance régulière.

## Checklist rotation complète (urgence)

### 1. Supabase

- [ ] `SUPABASE_SECRET_KEY` (service_role) → Dashboard → Project Settings → API → Regenerate
- [ ] `SUPABASE_PUBLISHABLE_KEY` (anon) → Regenerate
- [ ] S3 Storage keys → Dashboard → Storage → S3 Access Keys → Regenerate
- [ ] JWT secret → Dashboard → Settings → API → JWT Secret → Regenerate

### 2. Cloudflare

- [ ] Pages deployment token → Dashboard → Pages → Settings → API tokens
- [ ] RATE_LIMIT_KV binding
- [ ] Domain API token

### 3. GitHub

- [ ] `DATABASE_URL_BACKUP`
- [ ] `SUPABASE_STORAGE_S3_KEY` / `SECRET`
- [ ] `GPG_RECIPIENT` (si rotation clé GPG)
- [ ] `GPG_PUBLIC_KEY`
- [ ] `BACKUP_ACK_TOKEN`

### 4. Fly.io (Meilisearch)

- [ ] `MEILI_MASTER_KEY`

### 5. Resend

- [ ] `RESEND_API_KEY`

### 6. VAPID (Web Push)

- [ ] `VAPID_PRIVATE_KEY` + `VAPID_PUBLIC_KEY`

### 7. Sentry

- [ ] `SENTRY_AUTH_TOKEN`

### 8. Application

- [ ] `PAYLOAD_SECRET`
- [ ] `CRON_INTERNAL_TOKEN`
- [ ] `BACKUP_ACK_TOKEN`
- [ ] `DIGEST_UNSUBSCRIBE_SECRET`
- [ ] `NEWSLETTER_TOKEN_SECRET`

## Rotation clé GPG (annuelle)

```bash
# 1. Générer nouvelle paire
gpg --full-generate-key
# RSA 4096, backup@nimes-sud.fr

# 2. Exporter publique
gpg --armor --export backup@nimes-sud.fr > infrastructure/backup/gpg-public.asc

# 3. Sceller privée dans 1Password

# 4. Re-chiffrer les N derniers backups (optionnel, recommandé 30 jours)
for f in backups/postgres/*.sql.gz.gpg; do
  gpg --decrypt "$f" | gpg --encrypt --recipient backup@nimes-sud.fr > "${f}.new"
  mv "${f}.new" "$f"
done
```

## Fréquences recommandées

| Secret                | Fréquence    | Événement déclencheur   |
| --------------------- | ------------ | ----------------------- |
| GPG keypair           | Annuelle     | Calendrier              |
| Supabase service_role | Semestrielle | Rotation régulière      |
| Cloudflare tokens     | Semestrielle | Rotation régulière      |
| CRON_INTERNAL_TOKEN   | Semestrielle | Rotation régulière      |
| BACKUP_ACK_TOKEN      | Semestrielle | Rotation régulière      |
| Tous les secrets      | Immédiate    | Compromission suspectée |

## Validation post-rotation

```bash
pnpm test:smoke
pnpm test:e2e -- tests/e2e/smoke.spec.ts
```

Vérifier que tous les crons répondent 200.
