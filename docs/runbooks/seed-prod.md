# Runbook — Seed en production

## Pré-requis

- Accès super-admin à Payload prod.
- Backup Supabase réalisé (snapshot manuel ou `pnpm db:backup`).
- Contenu NDE validé par le curé (checklist signée).
- `SEED_FORCE_PRODUCTION=true` positionné.

## Étapes

1. **Backup**

   ```bash
   # Snapshot manuel via dashboard Supabase
   # OU
   pnpm db:backup
   ```

2. **Review finale**
   - Vérifier que tous les YAML dans `docs/seed-data/nde/` sont à jour.
   - Confirmer que `gray-matter` et `js-yaml` sont installés (`pnpm install`).

3. **Exécution**

   ```bash
   SEED_FORCE_PRODUCTION=true pnpm seed:all
   ```

4. **Vérification**
   - Home NDE : feed annonces, calendrier, homélies visibles.
   - Bandeau absent sur NDE.
   - Bandeau présent sur les 4 autres paroisses.
   - Lighthouse mobile ≥ 90 perf, ≥ 95 a11y.

5. **Audit log**
   - Vérifier entrée `AuditLog.action: 'seed.nde.completed'`.
   - Archiver la checklist signée du curé.

## Rollback

Restaurer le snapshot Supabase pré-seed.

## Contacts

- Samy (tech lead) — pour problème technique.
- Curé NDE — pour validation contenu.
