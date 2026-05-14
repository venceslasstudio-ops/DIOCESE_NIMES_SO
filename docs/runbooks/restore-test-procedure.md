# Procédure de test restore mensuel

> Référence : Story 9.5 — AC-9

## Fréquence

1er du mois à 04:00 UTC via GitHub Actions (`.github/workflows/restore-test.yml`).

## Objectifs

- Vérifier que les backups PostgreSQL, Storage et Auth sont restaurables.
- Mesurer le RTO réel.
- Générer un rapport chiffré.

## Étapes manuelles (pour exécution ponctuelle)

1. **Créer un projet Supabase preview**

   ```bash
   # Via Management API
   curl -X POST https://api.supabase.com/v1/projects \
     -H "Authorization: Bearer $SUPABASE_MANAGEMENT_TOKEN" \
     -d '{ "name": "restore-test-<mois>", "organization_id": "...", "region": "eu-west-3" }'
   ```

2. **Restore PostgreSQL**

   ```bash
   pnpm tsx scripts/backup/restore-postgres.ts --date $(date +%F) --target $PREVIEW_DATABASE_URL --yes
   ```

3. **Restore Storage**

   ```bash
   pnpm tsx scripts/backup/restore-storage.ts --date $(date +%F) --bucket medias --yes
   ```

4. **Restore Auth**

   ```bash
   pnpm tsx scripts/backup/restore-auth.ts --date $(date +%F) --target-project-ref $PREVIEW_REF --yes
   ```

5. **Smoke test**

   ```bash
   pnpm test:smoke -- --env preview
   ```

6. **Vérification données**
   - `paroisses` ≥ 5
   - `annonces` > 0
   - `utilisateurs` > 0

7. **Teardown**
   - Supprimer le projet preview (éviter les coûts)

## Rapport attendu

Fichier : `docs/audits/restore-tests/<YYYY-MM>.md`

```markdown
# Restore test — 2026-05

## Résumé

- Date : 2026-05-01
- Statut : ✅ Succès / ❌ Échec
- RTO mesuré : XX min

## Résultats

| Composant  | Durée  | Taille | Statut |
| ---------- | ------ | ------ | ------ |
| PostgreSQL | 12 min | 15 MB  | ✅     |
| Storage    | 35 min | 120 MB | ✅     |
| Auth       | 4 min  | 2 MB   | ✅     |

## Smoke test

- /api/aelf : ✅
- /api/calendar : ✅
- Login flow : ✅

## Conclusion

...
```

## Alertes

En cas d'échec :

- Sentry alert : severity warning
- Slack ops : `#ops-nimes-sud`
