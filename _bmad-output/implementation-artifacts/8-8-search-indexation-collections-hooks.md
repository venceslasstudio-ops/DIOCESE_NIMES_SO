# Story 8.8 : Indexation des collections Annonces, Homélies, Évènements, Groupes vers Meilisearch — hooks Payload + queue + réindex complet + cohérence

Status: ready-for-dev

## Story

En tant que **paroissien qui publie une annonce à 14h32 et qui s'attend à la retrouver via la recherche dès 14h33, et en tant qu'admin qui doit pouvoir reconstruire l'intégralité de l'index Meilisearch si quelque chose se désynchronise**,
je veux **que chaque création/modification/suppression d'`Annonce`, `Homélie`, `Évènement` ou `Groupe` mette à jour l'index Meilisearch correspondant en quasi-temps réel (≤ 30 s) via un hook Payload `afterChange` + queue débouncée, que la suppression côté Payload supprime immédiatement de l'index, et qu'une commande `pnpm search:reindex` recompose tout depuis zéro de façon idempotente**,
afin de **garantir la cohérence index ↔ DB en continu, ne jamais afficher de résultat fantôme (doc supprimé toujours indexé), et offrir une procédure de récupération simple en cas de désynchronisation**.

## Contexte et dépendances

- **Pré-requis** :
  - Story 8.7 (`SearchProvider` + Meilisearch provisionné + tokens).
  - Stories 2.x (Annonces), 3.x (Homélies), 4.x (Evenements), 4.x (Groupes).
- **Couplages** :
  - Story 8.9 (UI search — consommatrice).
  - Story 8.2 (autre hook `afterChange` — pas de conflit, mais composer).
  - Story 8.4 (autre hook `afterChange` WP sync — idem, composer).
- **Source de vérité** :
  - Index Meilisearch (story 8.7).
  - DB Payload (source primaire — l'index est dérivé).
- **Hors-périmètre** :
  - Indexation de IntentionsPriere (perso, RGPD — pas indexé).
  - Indexation de VieParoisse (RGPD — pas indexé).
  - Indexation de Utilisateurs (privé).
  - Indexation des Médias (pas pertinent).
  - Indexation Paroisses (peu de docs, recherche directe via filter UI).

## Acceptance Criteria

1. **AC-1 — Mappers vers `SearchDocument`** :
   - Fichier : `lib/search/mappers/`.
     - `annonce-to-search-doc.ts` :
       - `id`: doc Payload ID.
       - `indexName`: `'annonces'`.
       - `title`: `annonce.titre`.
       - `body`: Lexical → texte plain (helper story 8.1).
       - `paroisseSlug`: `annonce.paroisse.slug` (résoudre relation).
       - `categorie`: `annonce.categorie`.
       - `tags`: `annonce.tags?.map(t => t.label)`.
       - `url`: `/annonces/${annonce.slug}`.
       - `publishedAt`: `annonce.dateAffichage?.getTime() ?? annonce.publishedAt?.getTime() ?? annonce.createdAt.getTime()`.
       - `extra: { extrait: annonce.extraitAuto }`.
     - `homelie-to-search-doc.ts` :
       - title, body (transcript ou Lexical), paroisseSlug si dispo, url `/prier/homelies/<slug>`, publishedAt.
     - `evenement-to-search-doc.ts` :
       - title, body (description), paroisseSlug, categorie (event type), url `/communaute/calendrier/<id>` ou similaire, publishedAt = dateDebut.
     - `groupe-to-search-doc.ts` :
       - title (nom du groupe), body (description), paroisseSlug, tags (mouvement/activité), url `/communaute/groupes/<slug>`.
   - **Sanitization** : tous les `body` passent par `lexical-to-text` (8.1) ou stripping HTML (cohérent).
   - **Statut filtre** : seuls les docs `publié` (statut `publiee` selon collection) sont mappés ; si doc en draft → return `null` (le hook skip).
   - Tests unitaires sur chaque mapper avec fixtures.

2. **AC-2 — Queue d'indexation débouncée** :
   - Fichier : `lib/search/index-queue.ts`.
   - API :
     ```ts
     enqueueIndex(opts: { collection: string; docId: string; action: 'upsert'|'delete' }): void
     ```
   - Comportement :
     - Accumule pendant **15 s** (configurable `SEARCH_INDEX_DEBOUNCE_MS`).
     - Au timeout, batch les opérations par index Meilisearch (regroupement upsert vs delete).
     - Envoie un seul batch à Meilisearch via `provider.indexDocuments` / `deleteDocuments`.
     - Tracker `taskId` Meilisearch retourné pour observabilité.
   - **Lock** : un seul flush en cours par index à la fois.
   - **Stateless safety** : queue en mémoire, idem story 8.2 (Cloudflare Pages stateless → admin Payload tourne sur Node, queue OK ; cron de cohérence en filet).
   - Tests unit : enqueue 20 → batch 1.

3. **AC-3 — Hooks Payload `afterChange`** :
   - Hook commun `hooks/search/index-after-change.ts` :
     - Reçoit `{ doc, previousDoc, operation, collection }`.
     - Si `operation === 'create' || operation === 'update'` :
       - Si doc devient ou reste `publié` → enqueue `upsert`.
       - Si doc passe de `publié` → `draft` → enqueue `delete`.
     - Si `operation === 'delete'` (via `afterDelete`) → enqueue `delete`.
   - Composer avec hooks existants (story 8.2 régénération feuille, story 8.4 sync WP) sans conflit.
   - Test : modifier annonce statut draft → search index supprime.

4. **AC-4 — Commande de réindexation complète** :
   - Script : `scripts/search/reindex-all.ts`.
   - Commande : `pnpm search:reindex [--collection annonces|homelies|evenements|groupes|all] [--dry-run] [--batch-size 100]`.
   - Logique :
     1. Confirme (interactif sauf flag `--yes`).
     2. Pour chaque collection :
        - Stream tous les docs publiés (pagination 100 par 100).
        - Map vers `SearchDocument`.
        - Send batch à Meilisearch.
        - Print progression `[annonces] 350/500 (70%)`.
     3. (Optionnel) Compare counts DB vs Meilisearch après run → warning si diff.
   - `--dry-run` : map + count mais n'envoie pas.
   - Logging structuré.
   - Sortie code 0 succès, 1 erreur.

5. **AC-5 — Cron de cohérence (drift detection)** :
   - `app/api/cron/search-coherence/route.ts`.
   - Trigger : chaque jour à 03h30.
   - Logique :
     1. Pour chaque index : compte docs Meilisearch.
     2. Compte docs DB Payload (publiés).
     3. Si diff > 5 % ou > 20 docs : log warning + AuditLog.
     4. (Optionnel) lance reindex auto si diff > 20 % (param `SEARCH_AUTO_REINDEX_ON_DRIFT=true`).
   - Permet de détecter qu'un hook a été manqué.

6. **AC-6 — Initialisation au boot** :
   - Premier deploy : il faut indexer toute la DB existante.
   - **Procédure** :
     - 1ère install : runner ops lance `pnpm search:reindex --collection all --yes`.
     - Documenté dans `docs/ops/search-runbook.md`.
   - **Auto-init en dev** (optionnel) : si `SEARCH_AUTO_INDEX_ON_BOOT=true` (jamais en prod), lance reindex au démarrage admin. Faciliter onboarding.

7. **AC-7 — Suppression et tombstones** :
   - Quand un doc est `delete` Payload → suppression immédiate de l'index.
   - Pas de tombstone côté Meilisearch (suppression vraie).
   - Si `delete` Payload échoue à propager (réseau Meilisearch down) → enqueue retry via le cron de cohérence (le doc absent côté DB sera détecté et purgé).

8. **AC-8 — Gestion changement de statut** :
   - Publish → upsert.
   - Unpublish (publié → draft) → delete.
   - Republish (draft → publié) → upsert.
   - Détecter via `previousDoc.statut` vs `doc.statut`.

9. **AC-9 — Mise à jour des settings index** :
   - Au déploiement, si les settings (`searchableAttributes`, `synonyms`...) ont changé → réappliquer.
   - Hook au boot de l'admin (ou script `pnpm search:apply-settings`) qui exécute `provider.initializeIndexes()`.
   - Idempotent.

10. **AC-10 — Sécurité & sanitization** :
    - Body envoyé à Meilisearch : strip HTML, escape control chars, tronqué à 5000 chars max (perf indexation).
    - Aucun champ sensible (mot de passe utilisateur, email, tel personnel) ne doit fuiter.
    - Tokens admin Meilisearch en env, jamais en code.
    - AuditLog sur réindex complet.

11. **AC-11 — Tests** :
    - **Unit** :
      - Tous les mappers (`annonce-to-search-doc.test.ts` etc.).
      - `lib/search/index-queue.test.ts` (debounce, batch, lock).
      - `scripts/search/reindex-all.test.ts` (mock provider + Payload).
    - **Integration** :
      - `tests/integration/search-hook-annonce.test.ts` : publier annonce → 16 s → asserter présente dans Meilisearch mock.
      - `tests/integration/search-hook-unpublish.test.ts` : unpublish → asserter supprimée.
      - `tests/integration/search-coherence-cron.test.ts` : forcer drift → cron log warning.
      - `tests/integration/search-reindex-script.test.ts` : run script → all docs indexés.
    - **E2E** : Playwright (couplé story 8.9) — différé.
    - Tests **idempotence** : `reindex` deux fois → même état (pas de doublon).

12. **AC-12 — Documentation** :
    - `docs/architecture/search-indexation.md` :
      - Mappers (un par collection).
      - Queue débounce.
      - Hooks afterChange.
      - Procédure réindex.
      - Cron cohérence.
    - `docs/ops/search-runbook.md` (compléter section indexation) :
      - « Comment réindexer une collection ? »
      - « Comment détecter / corriger une désync ? »
      - « Que faire si Meilisearch down pendant indexation ? »
    - ADR-047 : « Indexation : hooks débouncés + cron cohérence (vs queue persistante) ».

## Tasks / Subtasks

- [ ] **Task 1 — Mappers** (AC #1)
  - [ ] 1.1 `lib/search/mappers/annonce-to-search-doc.ts` + tests.
  - [ ] 1.2 `homelie-to-search-doc.ts` + tests.
  - [ ] 1.3 `evenement-to-search-doc.ts` + tests.
  - [ ] 1.4 `groupe-to-search-doc.ts` + tests.
- [ ] **Task 2 — Queue débounce** (AC #2)
  - [ ] 2.1 `lib/search/index-queue.ts` + tests.
- [ ] **Task 3 — Hooks Payload** (AC #3, #7, #8)
  - [ ] 3.1 `hooks/search/index-after-change.ts`.
  - [ ] 3.2 Wiring sur Annonces (compose avec hooks existants).
  - [ ] 3.3 Wiring sur Homelies.
  - [ ] 3.4 Wiring sur Evenements.
  - [ ] 3.5 Wiring sur Groupes.
  - [ ] 3.6 `afterDelete` hooks.
- [ ] **Task 4 — Reindex script** (AC #4)
  - [ ] 4.1 `scripts/search/reindex-all.ts`.
  - [ ] 4.2 CLI args (commander ou simple parse).
  - [ ] 4.3 Stream pagination.
  - [ ] 4.4 Tests.
  - [ ] 4.5 Ajout `pnpm search:reindex` dans `package.json`.
- [ ] **Task 5 — Cron cohérence** (AC #5)
  - [ ] 5.1 `app/api/cron/search-coherence/route.ts`.
  - [ ] 5.2 Wrangler trigger 03h30.
  - [ ] 5.3 AuditLog si drift.
- [ ] **Task 6 — Settings boot** (AC #9)
  - [ ] 6.1 Script `pnpm search:apply-settings`.
  - [ ] 6.2 Auto-call optionnel au boot admin.
- [ ] **Task 7 — Sécurité** (AC #10)
  - [ ] 7.1 Sanitization body (truncate, strip).
  - [ ] 7.2 AuditLog reindex.
- [ ] **Task 8 — Tests** (AC #11)
  - [ ] 8.1 Unit mappers.
  - [ ] 8.2 Unit queue.
  - [ ] 8.3 Integration hooks + cron + reindex.
- [ ] **Task 9 — Documentation** (AC #12)
  - [ ] 9.1 `docs/architecture/search-indexation.md`.
  - [ ] 9.2 Compléter `docs/ops/search-runbook.md`.
  - [ ] 9.3 ADR-047.

## Dev Notes

### Debounce 15 s : justification

- Latence acceptable end-user (un fidèle ne va pas chercher l'annonce 5 s après publish).
- Réduit la charge Meilisearch (1 batch vs 20 calls si un contributeur sauve 20× en édition).
- Cohérent avec story 8.2 (debounce 45 s pour feuille — plus long car opération coûteuse).

### Hooks composition

- Annonces aura potentiellement 3+ `afterChange` hooks (feuille 8.2, WP sync 8.4, search 8.8).
- Payload supporte tableau de hooks → composer simplement (chaque hook est indépendant, non-bloquant).
- Documenter ordre indifférent (tous async fire-and-forget).

### Stratégie de drift

- Pourquoi un cron de cohérence ?
  - Hooks ratés (redémarrage Node pendant débounce, crash silencieux).
  - Modifications hors-hook (`payload.db.update` direct).
  - Imports DB / restore.
- Le cron est filet de sécurité.

### Reindex idempotence

- Meilisearch `addDocuments` upserts (replace if exists). Idempotent.
- L'ordre n'importe pas.
- Re-run 2x = même résultat.

### Pièges à éviter

- ❌ Ne **PAS** indexer drafts (search publique).
- ❌ Ne **PAS** indexer données perso (intentions, vie paroisse).
- ❌ Ne **PAS** envoyer Lexical JSON brut comme `body` (parsing côté search inutile).
- ❌ Ne **PAS** envoyer body > 50 KB par doc (truncate 5000 chars).
- ⚠️ Penser à la limite Meilisearch (taille payload batch).
- ⚠️ Si Meilisearch retourne 4xx → log error, n'enqueue pas retry (cohérence cron rattrapera).
- ⚠️ Si 5xx → re-tenter via queue cohérence.

### Project Structure Notes

```
lib/search/
  mappers/
    annonce-to-search-doc.ts
    homelie-to-search-doc.ts
    evenement-to-search-doc.ts
    groupe-to-search-doc.ts
  index-queue.ts
hooks/search/index-after-change.ts                   (nouveau)
scripts/search/
  reindex-all.ts
  apply-settings.ts
app/api/cron/search-coherence/route.ts               (nouveau)
package.json                                         (modifié — scripts)
docs/architecture/search-indexation.md
docs/decisions/ADR-047-search-indexation-debounce-coherence.md
tests/unit/lib/search/mappers/*.test.ts
tests/unit/lib/search/index-queue.test.ts
tests/unit/scripts/search/reindex-all.test.ts
tests/integration/search-hook-annonce.test.ts
tests/integration/search-hook-unpublish.test.ts
tests/integration/search-coherence-cron.test.ts
tests/integration/search-reindex-script.test.ts
wrangler.toml                                         (modifié — cron 03h30)
```

### References

- [Source: Story 8.7] — `SearchProvider` abstraction.
- [Source: Story 8.1] — `lexical-to-text.ts` helper.
- [Source: Story 8.2 / 8.4] — pattern hooks composables.
- [Meilisearch Tasks API].

### Library/Framework Requirements

- `meilisearch` SDK (déjà ajouté 8.7).
- Pas de nouvelle dépendance.

### Testing Requirements

- Vitest unit + integration.
- Coverage ≥ **88 %** sur `lib/search/mappers/*` et `index-queue.ts`.

## Security Requirements

- Sanitization body strict.
- Aucun champ perso indexé.
- AuditLog reindex.
- Tokens admin Meilisearch jamais loggés.

## Performance Budget

- Hook overhead ≤ 5 ms (juste enqueue).
- Batch indexation ≤ 500 ms pour 100 docs.
- Reindex complet (5 paroisses, ~ 1000 docs total) ≤ **30 s**.

## Observability Requirements

- Pino : `search.index.enqueue/flush/success/error`.
- AuditLog : `search.reindex.started/completed`, `search.coherence.drift`.
- Métriques : count docs indexés, latence batch.

## Quality Gates (Definition of Done)

**Code & Build**
- [ ] `pnpm lint` 0 erreur
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass

**Tests & Coverage**
- [ ] `pnpm test` 100 % vert
- [ ] Coverage ≥ 88 %
- [ ] Test debounce batch vert
- [ ] Test hook unpublish → delete vert
- [ ] Test reindex idempotence vert
- [ ] Test cron cohérence drift vert

**Ops**
- [ ] `pnpm search:reindex` exécuté en preview avec succès (capture)
- [ ] Cron 03h30 configuré
- [ ] AuditLogs visibles après reindex

**Sécurité**
- [ ] Sanitization body testée (>5000 chars truncate)
- [ ] Aucun champ perso indexé (revue manuelle des mappers)
- [ ] Aucun token loggé

**Documentation**
- [ ] `docs/architecture/search-indexation.md` complet
- [ ] `docs/ops/search-runbook.md` section indexation
- [ ] ADR-047

**PR**
- [ ] Capture run reindex avec progression
- [ ] Capture AuditLog drift en cron
- [ ] Capture Meilisearch dashboard avec counts par index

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
- 2026-05-12 : Story créée pour Epic 8.
