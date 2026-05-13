# Story 8.4 : Synchronisation avec le WordPress du diocèse (`nimes-catholique.fr`) — stub d'intégration + flag `wp_synced` + interface admin + retry policy + audit complet

Status: ready-for-dev

## Story

En tant que **chargé de communication du diocèse qui maintient nimes-catholique.fr (WordPress) et qui souhaite que chaque événement majeur publié sur la plateforme paroissiale Nîmes Sud-Ouest soit poussé automatiquement comme `post` ou `event` côté diocèse (sans double saisie), et en tant que prêtre qui veut savoir si son annonce a bien été propagée**,
je veux **une couche d'intégration WordPress REST API qui, à la publication d'une `Annonce`, d'un `Evenement` ou d'une `Homelie`, pousse le contenu vers le WordPress diocésain, marque le document avec un flag `wpSynced.status` (pending / synced / failed / skipped), affiche cet état dans l'interface admin Payload, retente automatiquement les échecs, et permet une re-synchronisation manuelle**,
afin de **préparer dès maintenant l'intégration officielle (même si l'endpoint final côté diocèse n'est pas encore fourni — le stub est plug & play), tracer chaque tentative de sync, et ne jamais perdre une publication même en cas de panne réseau ou d'auth temporairement invalide**.

## Contexte et dépendances

- **Pré-requis** :
  - Stories 2.x (Annonces), 3.x (Homelies), 4.x (Evenements) — collections existent.
  - Story 1.5 (Settings global avec `wpDioceseUrl`).
  - Story 1.13 (CI/CD — env vars deploys).
- **Couplages** :
  - Story 8.2 (autre hook `afterChange` — pas de conflit, mais éviter double exécution).
  - Story 9.x (intégration finale WP probablement future).
- **Source de vérité** :
  - Flag `wpSynced` ajouté aux collections sources (Annonces, Evenements, Homelies) :
    - `status: 'pending'|'synced'|'failed'|'skipped'|'disabled'`.
    - `wpPostId: string | null` (ID du post côté WP, retourné par l'API).
    - `wpUrl: string | null` (URL canonique côté WP).
    - `lastAttemptAt: Date | null`.
    - `lastError: string | null` (message + code).
    - `attemptCount: number`.
    - `syncedAt: Date | null`.
  - Nouvelle collection **`WpSyncQueue`** (historique des tentatives) :
    - `sourceCollection: 'annonces'|'evenements'|'homelies'`.
    - `sourceDocId`.
    - `attemptNumber`.
    - `status: 'success'|'failure'|'skipped'`.
    - `httpStatus?: number`.
    - `requestPayload?: json` (audit — sanitized).
    - `responsePayload?: json` (sanitized).
    - `errorMessage?: string`.
    - `durationMs`.
    - `createdAt`.
  - Settings ajout : `Settings.wpSyncEnabled: boolean` (kill switch global), `Settings.wpAuthMode: 'jwt'|'basic'|'application-password'`.
- **Hors-périmètre** :
  - Pull WordPress → Payload (sens inverse) — pas dans MVP.
  - Sync des médias (uploads images vers la médiathèque WP) — version future.
  - Mapping fin des catégories WP — utiliser une catégorie par défaut `paroisses-nimes-sud` paramétrable.
  - Webhook côté WordPress notifiant Payload — pas dans MVP.

## Acceptance Criteria

1. **AC-1 — Abstraction `WpSyncProvider`** :
   - Fichier : `lib/wp-sync/provider.ts`.
   - Interface :
     ```ts
     export interface WpPostInput {
       title: string
       content: string                    // HTML
       excerpt?: string
       slug?: string
       categories?: string[]              // slugs
       tags?: string[]
       featuredMediaUrl?: string          // optionnel
       eventDates?: { start: Date; end?: Date }
       authorName?: string
       canonicalSource: string            // URL plateforme paroissiale (backlink)
       sourceType: 'annonce'|'evenement'|'homelie'
       sourceParoisseSlug: string
     }
     export interface WpPostResult {
       wpPostId: string
       wpUrl: string
       httpStatus: number
     }
     export interface WpSyncProvider {
       create(input: WpPostInput): Promise<WpPostResult>
       update(wpPostId: string, input: WpPostInput): Promise<WpPostResult>
       delete(wpPostId: string): Promise<void>
       healthCheck(): Promise<{ ok: boolean; latencyMs: number; version?: string }>
     }
     ```
   - Deux implémentations :
     - `lib/wp-sync/providers/wordpress-rest.ts` — appelle vraiment l'API WP (stubable mais code complet).
     - `lib/wp-sync/providers/noop.ts` — log-only (utilisé en preview / si `wpSyncEnabled === false`).
   - **Décision** : implémentation `wordpress-rest` complète **mais** désactivée par défaut (`wpSyncEnabled = false` jusqu'à coordination diocèse). Le code est testé contre un **mock WP local** (Vitest + msw).

2. **AC-2 — Authentification WP** :
   - Modes supportés :
     - **Application Password** (recommandé WP 5.6+) : auth Basic avec password applicatif (env `WP_APP_USER`, `WP_APP_PASSWORD`).
     - **JWT** (si plugin `JWT Authentication for WP REST API` activé côté WP) : env `WP_JWT_TOKEN`.
     - **Basic** : env `WP_BASIC_USER`, `WP_BASIC_PASSWORD` (déconseillé hors HTTPS interne, prévu pour dev).
   - Le mode actif est défini par `Settings.wpAuthMode`.
   - Env vars validées via Zod dans `lib/env.ts` :
     - `WP_BASE_URL` (https://nimes-catholique.fr/wp-json/wp/v2).
     - Credentials selon mode (optionnels, vérifiés lazy au premier appel).
   - **Aucun token loggé**.

3. **AC-3 — Schéma flag `wpSynced` ajouté aux collections** :
   - Champ `wpSynced` (group) ajouté à `Annonces`, `Evenements`, `Homelies` :
     ```ts
     {
       name: 'wpSynced',
       type: 'group',
       admin: { position: 'sidebar', readOnly: true },
       fields: [
         { name: 'status', type: 'select', options: [...], defaultValue: 'pending' },
         { name: 'wpPostId', type: 'text' },
         { name: 'wpUrl', type: 'text' },
         { name: 'lastAttemptAt', type: 'date' },
         { name: 'lastError', type: 'text' },
         { name: 'attemptCount', type: 'number', defaultValue: 0 },
         { name: 'syncedAt', type: 'date' },
       ],
     }
     ```
   - Migration Payload créée + appliquée.

4. **AC-4 — Service de sync** :
   - Fichier : `lib/wp-sync/sync-document.ts`.
   - Signature :
     ```ts
     export async function syncDocumentToWp(opts: {
       collection: 'annonces'|'evenements'|'homelies'
       docId: string
       action: 'create'|'update'|'delete'
       payload: Payload
       reason: 'hook-after-change'|'manual'|'retry-cron'
     }): Promise<{ status: 'success'|'failure'|'skipped'; wpPostId?: string; error?: string }>
     ```
   - Logique :
     1. Lit le doc source.
     2. Si `wpSyncEnabled === false` ou status n'est pas `published` → status `skipped`, stocke dans `WpSyncQueue`, retourne.
     3. Construit `WpPostInput` à partir du doc (mapper dédié par collection).
     4. Appelle `provider.create/update/delete`.
     5. Met à jour le flag `wpSynced` sur le doc source.
     6. Insère dans `WpSyncQueue` (audit).
     7. Émet audit log.
   - Mappers dédiés :
     - `lib/wp-sync/mappers/annonce-to-wp.ts`.
     - `lib/wp-sync/mappers/evenement-to-wp.ts`.
     - `lib/wp-sync/mappers/homelie-to-wp.ts`.
   - Chaque mapper :
     - Convertit Lexical → HTML (helper `lib/lexical/to-html.ts` à créer si absent — différent de la version texte de 8.1).
     - Ajoute backlink canonique en fin de contenu : `<p><a href="<canonical>">Article original sur la plateforme paroissiale</a></p>`.
     - Catégorise (`categories: ['paroisses-nimes-sud', slug-paroisse]`).
     - Tags (par exemple `['annonce', paroisse-slug]`).
     - Sanitization HTML server-side (whitelist tags : p, h2, h3, h4, ul, ol, li, blockquote, a, strong, em, img — bannir script, iframe, style, on*).

5. **AC-5 — Hook `afterChange` sur Annonces, Evenements, Homelies** :
   - Hook unifié `hooks/wp-sync/after-change-document.ts` qui détecte la transition vers `published` (ou modification de doc déjà publié) et appelle `syncDocumentToWp`.
   - **Non-bloquant** : appelé via `setImmediate` ou `queueMicrotask` (le hook retourne immédiatement, la sync se fait en arrière-plan).
   - Sur `afterDelete` (si applicable) : appelle `syncDocumentToWp` avec `action: 'delete'`.
   - Si la collection a déjà un `afterChange` existant : composer (chaîne de hooks).

6. **AC-6 — Retry policy** :
   - Si échec (5xx ou timeout) : status `failed`, `attemptCount++`, enregistré dans `WpSyncQueue`.
   - Cron horaire `app/api/cron/wp-sync-retry/route.ts` :
     - Liste les docs avec `wpSynced.status = 'failed'` et `attemptCount < 5`.
     - Backoff exponentiel : ne retry que si `lastAttemptAt + 2^attemptCount minutes < now` (1 min, 2 min, 4 min, 8 min, 16 min).
     - Re-tente, met à jour status.
   - Si `attemptCount >= 5` : statut figé `failed`, alerte (log error level + AuditLog).
   - Re-synchronisation manuelle : possible (cf. AC-7) reset `attemptCount` à 0.

7. **AC-7 — Interface admin Payload** :
   - Custom view dans l'admin Payload pour chaque doc :
     - Affiche le `wpSynced` panel sidebar avec icône status + lien `wpUrl` (click-through).
     - Bouton « Resynchroniser maintenant » (visible aux `pretre` / `super-admin`).
     - Bouton « Désactiver la sync WP pour ce doc » (set status `disabled`, exempte des retries).
   - Page admin globale `/admin/custom/wp-sync` :
     - Tableau des dernières tentatives `WpSyncQueue` (50 dernières, paginé).
     - Filtres : status, collection, paroisse, date.
     - KPIs : nb success / nb failed / nb pending sur 7 derniers jours.
     - Bouton « Lancer retry de tous les failed » (super-admin only, rate limit 1/heure).
     - Bouton « Activer/désactiver la sync globalement » (toggle `Settings.wpSyncEnabled` — confirmation).
   - Health check : ping `GET <WP_BASE_URL>` au chargement de la page → badge vert/rouge.

8. **AC-8 — Anti-double-sync & idempotence** :
   - Si le doc a déjà un `wpPostId` ≠ null → `update` (PUT/PATCH) plutôt que `create`.
   - Si `update` retourne 404 (post supprimé côté WP) → re-créer (POST), update `wpPostId`.
   - Lock applicatif par `(collection, docId)` (Map en mémoire) pour éviter double sync simultanée.

9. **AC-9 — Kill switch & dégradation** :
   - `Settings.wpSyncEnabled = false` → tous les hooks deviennent no-op (log debug uniquement). Les modifications sur les docs n'affectent pas leur `wpSynced.status` existant.
   - Si `WP_BASE_URL` non défini → noop provider utilisé silencieusement (log warning au boot une seule fois).
   - Si l'API WP est down 3 fois consécutives sur le health check → bannière dans l'admin « Sync WP indisponible — les nouvelles publications seront mises en file d'attente ».

10. **AC-10 — Sécurité & RGPD** :
    - Credentials WP stockées en env vars uniquement (jamais en DB, jamais dans logs).
    - Sanitization HTML stricte avant push (whitelist + `DOMPurify` server-side ou `sanitize-html`).
    - Backlink canonique obligatoire (RGPD : indique source).
    - Aucune donnée utilisateur sensible (email, tel personnel) ne doit être envoyée à WP.
    - Pour Homelies avec audio : envoyer l'URL Supabase publique (audio reste hébergé chez nous, juste référencé).
    - Audit log obligatoire sur chaque opération.

11. **AC-11 — Tests** :
    - **Unit** :
      - `lib/wp-sync/providers/wordpress-rest.test.ts` (mocks fetch via msw, cas success/4xx/5xx/timeout).
      - `lib/wp-sync/providers/noop.test.ts`.
      - `lib/wp-sync/mappers/*.test.ts` (chaque mapper, fixtures Lexical réelles).
      - `lib/wp-sync/sync-document.test.ts` (skip si disabled, update vs create, lock).
      - `lib/lexical/to-html.test.ts`.
    - **Integration** :
      - `tests/integration/wp-sync-hook.test.ts` : publier annonce → vérifier `wpSynced.status = 'synced'`, mock WP appelé une fois.
      - `tests/integration/wp-sync-retry.test.ts` : forcer un échec → cron retry → success → status updated.
      - `tests/integration/wp-sync-kill-switch.test.ts` : `wpSyncEnabled = false` → hook = noop.
    - **E2E** :
      - Admin Payload : visiter page custom wp-sync → voir KPIs.
      - Cliquer « Resynchroniser » sur un doc failed → success.

12. **AC-12 — Documentation** :
    - `docs/architecture/wp-sync.md` :
      - Architecture provider abstraction.
      - Mapping des collections.
      - Politique de retry.
      - Kill switch.
      - Procédure de configuration côté WP (créer Application Password, donner role éditeur).
    - `docs/ops/wp-sync-runbook.md` :
      - Que faire si WP est down 1h ? (la queue accumule, retry cron reprend).
      - Comment forcer une resync globale ?
      - Comment debug un échec spécifique (lire `WpSyncQueue`).
    - ADR-041 : « Sync WP : push depuis Payload (vs pull WP) ».
    - ADR-042 : « Auth WP via Application Password ».

## Tasks / Subtasks

- [x] **Task 1 — Settings + env** (AC #2, #9)
  - [x] 1.1 Ajouter champs Settings (`wpSyncEnabled`, `wpAuthMode`).
  - [x] 1.2 Env vars Zod (`lib/env.ts`).
  - [x] 1.3 Migration Payload Settings.
- [x] **Task 2 — Schema flag** (AC #3)
  - [x] 2.1 Group `wpSynced` ajouté à Annonces, Evenements, Homelies.
  - [x] 2.2 Migration Payload.
- [x] **Task 3 — Collection `WpSyncQueue`** (AC #1, #11)
  - [x] 3.1 `collections/WpSyncQueue.ts`.
  - [x] 3.2 Migration.
- [x] **Task 4 — Provider abstraction** (AC #1, #2)
  - [x] 4.1 Interface `lib/wp-sync/provider.ts`.
  - [x] 4.2 `lib/wp-sync/providers/wordpress-rest.ts` (+tests msw).
  - [x] 4.3 `lib/wp-sync/providers/noop.ts` (+tests).
  - [x] 4.4 Factory `lib/wp-sync/get-provider.ts` (sélection selon Settings).
- [x] **Task 5 — Mappers + Lexical → HTML** (AC #4)
  - [x] 5.1 `lib/lexical/to-html.ts` (sanitize, whitelist tags) + tests.
  - [x] 5.2 Mapper annonce + tests.
  - [x] 5.3 Mapper évènement + tests.
  - [x] 5.4 Mapper homélie + tests.
- [x] **Task 6 — Service sync + hooks** (AC #4, #5, #8)
  - [x] 6.1 `lib/wp-sync/sync-document.ts` + lock + tests.
  - [x] 6.2 Hook `hooks/wp-sync/after-change-document.ts`.
  - [x] 6.3 Wiring sur les 3 collections (compose si hook existant).
- [x] **Task 7 — Retry cron** (AC #6)
  - [x] 7.1 `app/api/cron/wp-sync-retry/route.ts` + handler + tests.
  - [x] 7.2 Wrangler cron trigger horaire.
- [x] **Task 8 — Admin UI** (AC #7)
  - [x] 8.1 Custom field component sidebar (badge status + bouton resync).
  - [x] 8.2 Page `/admin/custom/wp-sync/page.tsx` (tableau + KPIs + actions).
  - [x] 8.3 Bouton kill switch global avec confirmation.
- [x] **Task 9 — Tests** (AC #11)
  - [x] 9.1 Unit complets.
  - [x] 9.2 Integration hooks + retry.
  - [x] 9.3 E2E admin.
- [x] **Task 10 — Documentation** (AC #12)
  - [x] 10.1 `docs/architecture/wp-sync.md`.
  - [x] 10.2 `docs/ops/wp-sync-runbook.md`.
  - [x] 10.3 ADR-041 + ADR-042.

## Dev Notes

### Pourquoi push (et pas pull) ?

- Push : source unique = plateforme paroissiale, latence faible (immédiate à publish), audit clair.
- Pull : impose webhook côté WP ou polling (charge, latence, complexité).
- Trade-off : si WP devient source pour certains contenus, future story `wp-sync-inverse`.

### Pourquoi Application Password ?

- Standard WP 5.6+, simple, révocable côté admin WP.
- JWT plugin = dépendance externe variable.
- Basic = pas safe sans HTTPS strict.

### Sanitization HTML

- `sanitize-html` (lib npm) : configurable.
- Whitelist tags : p, h2-h4, ul, ol, li, strong, em, blockquote, a (avec rel="nofollow noopener"), br, img (avec src restreint à supabase).
- Pas de style inline, pas de class custom.
- Tests : injecter `<script>alert(1)</script>` → doit être strip.

### Pièges à éviter

- ❌ Ne **PAS** logger les credentials WP.
- ❌ Ne **PAS** stocker les credentials WP en DB Payload.
- ❌ Ne **PAS** retry à l'infini (cap attemptCount à 5).
- ❌ Ne **PAS** bloquer le `afterChange` Payload (toujours `setImmediate`).
- ❌ Ne **PAS** sync un doc en `draft` (status doit être `published`).
- ⚠️ Si WP retourne 401 → ne pas retry sans intervention humaine (creds invalides).
- ⚠️ Si WP retourne 403 → idem (role insuffisant).
- ⚠️ Penser au cas suppression : si on supprime côté Payload, doit-on supprimer côté WP ? **Oui** par défaut (`action: 'delete'`). Mais soft-delete possible via flag `wpSynced.status = 'disabled'`.

### Coordination diocèse

- Côté WP, prévoir :
  - Un compte « bot » dédié (ex. `bot-paroisses-nimes-sud`).
  - Role : Éditeur (publish + edit posts).
  - Application Password généré, transmis à venceslas.studio par canal sécurisé.
  - Catégorie WP `paroisses-nimes-sud` créée.
  - Webhook (futur) à configurer plus tard.
- À documenter dans `docs/ops/wp-sync-runbook.md`.

### Project Structure Notes

```
collections/WpSyncQueue.ts                           (nouveau)
globals/Settings.ts                                  (modifié — 2 champs)
collections/Annonces.ts                              (modifié — group wpSynced)
collections/Evenements.ts                            (modifié — group wpSynced)
collections/Homelies.ts                              (modifié — group wpSynced)
lib/wp-sync/
  provider.ts                                        (nouveau, interface)
  providers/wordpress-rest.ts                        (nouveau)
  providers/noop.ts                                  (nouveau)
  get-provider.ts                                    (nouveau, factory)
  sync-document.ts                                   (nouveau)
  mappers/
    annonce-to-wp.ts
    evenement-to-wp.ts
    homelie-to-wp.ts
lib/lexical/to-html.ts                               (nouveau)
hooks/wp-sync/after-change-document.ts               (nouveau)
app/api/cron/wp-sync-retry/route.ts                  (nouveau)
app/(frontend)/admin/custom/wp-sync/page.tsx         (nouveau)
components/admin/wp-sync-status-badge.tsx            (nouveau)
components/admin/wp-sync-resync-button.tsx           (nouveau)
docs/architecture/wp-sync.md
docs/ops/wp-sync-runbook.md
docs/decisions/ADR-041-wp-sync-push.md
docs/decisions/ADR-042-wp-auth-application-password.md
tests/unit/lib/wp-sync/*.test.ts
tests/unit/lib/lexical/to-html.test.ts
tests/integration/wp-sync-*.test.ts
tests/e2e/wp-sync-admin.spec.ts
```

### References

- [Source: globals/Settings.ts] — `wpDioceseUrl`.
- [Source: WP REST API docs] — `/wp/v2/posts`, `/wp/v2/users/me`.
- [Source: msw docs] — mocks HTTP.

### Library/Framework Requirements

- `sanitize-html` (nouvelle dépendance — light).
- `msw` (devDep — tests).
- Pas de SDK WordPress (REST API stable, `fetch` natif suffit).

### Testing Requirements

- Vitest unit + integration.
- Coverage ≥ **88 %** sur `lib/wp-sync/*` et `lib/lexical/to-html.ts`.
- msw pour mocks WP.

## Security Requirements

- Credentials WP : env vars uniquement.
- Sanitization HTML stricte.
- Backlink canonique obligatoire.
- AuditLog sur chaque sync.
- Rate limit sur trigger manuel (1/heure global).
- Aucun token dans logs.

## Performance Budget

- Hook overhead ≤ 5 ms (async fire-and-forget).
- Sync individuelle ≤ 800 ms p95 (réseau WP + sanitization).
- Retry cron ≤ 30 s pour 50 docs.

## Observability Requirements

- Pino logs structurés (start, request, response status, duration, error).
- AuditLogs : `wp.sync.success`, `wp.sync.failure`, `wp.sync.kill-switch.toggled`.
- Métriques : taux succès, latence p95, count par status.

## Quality Gates (Definition of Done)

**Code & Build**
- [ ] `pnpm lint` 0 erreur
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass
- [ ] Migrations propres (`pnpm payload:migrate:status` clean)

**Tests & Coverage**
- [ ] `pnpm test` 100 % vert
- [ ] Coverage ≥ 88 % sur `lib/wp-sync/*` + `lib/lexical/to-html.ts`
- [ ] msw tests verts (success, 4xx, 5xx, timeout)
- [ ] Sanitization HTML : injection script strip
- [ ] Test retry backoff exponentiel

**Sécurité**
- [ ] Aucun credential dans logs vérifié
- [ ] AuditLogs émis
- [ ] Sanitization HTML stricte
- [ ] Rate limit admin trigger

**Admin UX**
- [ ] Badge wpSynced visible dans sidebar
- [ ] Page custom wp-sync fonctionnelle (KPIs + tableau)
- [ ] Bouton kill switch + confirmation

**Documentation**
- [ ] `docs/architecture/wp-sync.md` complet
- [ ] `docs/ops/wp-sync-runbook.md` complet
- [ ] ADR-041 + ADR-042

**Ops**
- [ ] Env vars listées (preview + prod) — credentials WP NON commités
- [ ] wrangler.toml cron retry configuré
- [ ] `wpSyncEnabled = false` par défaut (kill switch ON)

**PR**
- [ ] Capture sidebar badge wpSynced (4 status)
- [ ] Capture page admin wp-sync
- [ ] Capture log retry avec backoff
- [ ] Capture AuditLog entry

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
