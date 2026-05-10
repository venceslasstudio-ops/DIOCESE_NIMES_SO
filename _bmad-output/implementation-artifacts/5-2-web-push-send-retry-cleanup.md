# Story 5.2 : Envoi Web Push (`/api/push/send`) + retry exponentiel + dead subscription cleanup

Status: backlog

## Story

En tant que **système (hooks Payload, jobs internes)**,
je veux **un endpoint protégé qui envoie un push à un set d'utilisateurs ciblés, avec gestion robuste des erreurs, retry exponentiel et nettoyage automatique des subscriptions mortes**,
afin que **les notifications arrivent fiablement et que la base reste propre malgré les rotations VAPID/FCM/Mozilla et les désinstallations PWA**.

Cette story remplace les stubs `lib/push/send-push.ts` et `lib/notifications/notification-queue.ts` (créés story 2.12) par l'implémentation réelle web-push, et ajoute le cron de nettoyage référencé dans `crons/index.ts` (`/api/cron/push-cleanup`, daily 03:00).

## Acceptance Criteria

1. **AC-1 — Implémentation `lib/push/send-push.ts` (réelle)** :
   - Remplace le stub par une implémentation utilisant `web-push@^3.6` (lib server-only, **jamais bundlée client**).
   - Signature inchangée : `sendPush(subscription: PushSubscription, payload: PushNotificationPayload): Promise<SendPushResult>`.
   - **Type retour étendu** (compatible avec stub) :
     ```ts
     export type SendPushResult =
       | { ok: true; statusCode: number }
       | { ok: false; reason: 'expired' | 'invalid' | 'rate-limited' | 'network' | 'payload-too-large' | 'server-error'; statusCode?: number; retriable: boolean }
     ```
   - Mapping erreurs `web-push` → `reason` :
     - `404`, `410` → `expired` (subscription morte) → `retriable: false`.
     - `400`, `403` → `invalid` (clés VAPID mismatch ou payload corrompu) → `retriable: false`.
     - `413` → `payload-too-large` → `retriable: false`.
     - `429` → `rate-limited` → `retriable: true` (respect `Retry-After`).
     - `5xx` → `server-error` → `retriable: true`.
     - Erreur réseau (timeout, ECONNRESET) → `network` → `retriable: true`.
   - Timeout dur : **10 s** par envoi (`AbortController`).
   - VAPID lazy-load : `getVapidKeys()` appelé une fois et caché en module-level (jamais à chaque send).

2. **AC-2 — Retry exponentiel `lib/push/send-with-retry.ts`** :
   - Wrapper `sendPushWithRetry(subscription, payload, opts?)` :
     - Retries : 3 tentatives max (configurable), backoff exponentiel `[1s, 4s, 16s]` + jitter ±20 %.
     - Si `result.retriable === false` → arrête immédiatement et retourne le résultat.
     - Si `429` avec header `Retry-After` → respecte la valeur (clamp max 60 s).
   - **Pas de retry à l'intérieur d'un fan-out** : retry par subscription, pas par batch entier.

3. **AC-3 — Endpoint `POST /api/push/send` (interne)** :
   - **Pas exposé publiquement** : exige header `Authorization: Bearer ${CRON_INTERNAL_TOKEN}` (story 1.13). Sans → `401`.
   - Body Zod : `{ payload: PushNotificationPayload, targets: { userIds?: number[]; paroisseSlugs?: string[]; notifPref?: keyof NotifPrefs } }`.
   - Logique de ciblage (cf. helper `lib/notifications/resolve-recipients.ts`, AC-4) :
     - Récupère les utilisateurs matchant les filtres.
     - Filtre `pushSubscription !== null` ET `archived !== true`.
     - Filtre `notifPrefs[targets.notifPref] === true` si fourni.
   - Fan-out batché (50 par batch, `Promise.allSettled`) — voir AC-5.
   - Réponse JSON : `{ total, sent, failed, expired, errors: [{ userId, reason }] }`.
   - Performance : 1000 destinataires théoriques traités en ≤ 30 s (test stress).

4. **AC-4 — Helper `lib/notifications/resolve-recipients.ts`** :
   - `resolveRecipients(payload: BasePayload, targets: ResolveTargets): Promise<RecipientUser[]>`.
   - `RecipientUser = { id, pushSubscription, notifPrefs, paroisse, locale }` — type strict.
   - Limite par sécurité : **max 5000 destinataires par appel** (au-delà → throw `RecipientLimitExceeded`).
   - Index Postgres requis sur `(paroisse, archived)` et `(paroissesContrib, archived)` — vérifier que la migration story 1.7 les pose, sinon ajouter dans cette story (`pnpm payload:migrate:create --name idx_users_paroisse_archived`).

5. **AC-5 — Fan-out & cleanup automatique** :
   - Pour chaque résultat `expired` ou `invalid` → **appel atomique** `payload.update({ collection: 'utilisateurs', id, data: { pushSubscription: null }, context: { skipNotificationHook: true } })`.
   - Le cleanup est **best-effort** : si l'update échoue, on log mais on n'interrompt pas le batch.
   - Métrique log : `{ op: 'push.send.cleanup', userId, reason, statusCode }`.

6. **AC-6 — Endpoint cron `POST /api/cron/push-cleanup`** :
   - Header `Authorization: Bearer ${CRON_INTERNAL_TOKEN}` requis (cf. cron worker).
   - Logique : envoie un payload **silencieux** (`silent: true`) à toutes les subscriptions actives → tout 410/404 → cleanup.
   - **Alternative préférée** (sans envoyer de fake notif) : utilise `pushManager.getSubscription()` ne fonctionne pas server-side. Donc **lit la table audit `push.send.expired`** des 7 derniers jours et ré-applique le cleanup sur les ids non encore nettoyés.
   - Limite : 500 subscriptions max par run (pour rester sous le timeout CF Worker de 30 s).
   - Réponse `{ scanned, cleaned, errors }`.

7. **AC-7 — Mise à jour `lib/notifications/notification-queue.ts`** :
   - L'implémentation de `enqueueNotification(payload)` devient :
     ```ts
     // 1. Resolve recipients
     // 2. POST interne vers /api/push/send
     // 3. Log + return
     ```
   - **Garder la signature `Promise<void>`** (compatible stub story 2.12). Pas de breaking change pour les hooks existants (notifyModerationWorkflow, push-missions).
   - L'appel POST interne utilise `getRequestContext().env.SITE_URL` côté CF Workers, ou `process.env.SITE_URL` en dev — abstraction `lib/env.ts`.

8. **AC-8 — Audit trail** :
   - Nouvelle collection Payload **NON** : on utilise des logs structurés (Logtail) avec champ `op: 'push.send'` queryable.
   - Justification : un log Pino structuré est suffisant pour 1k-10k events/jour. Une table Payload ajouterait du bruit DB et des coûts Supabase. ADR `docs/architecture-decisions.md`.
   - Format log envoi réussi : `{ op: 'push.send', userId, statusCode, retries, durationMs, payloadType }`.
   - Format log envoi échoué : `{ op: 'push.send.failed', userId, reason, retries, statusCode }`.

9. **AC-9 — Tests** :
   - **Unit** (`lib/push/send-push.test.ts`) — mock `web-push` :
     - Happy path 201 → `{ ok: true, statusCode: 201 }`.
     - 410 → `{ ok: false, reason: 'expired', retriable: false }`.
     - 429 + `Retry-After: 5` → reason `rate-limited`, retriable.
     - Timeout 10 s → reason `network`, retriable.
     - 413 payload too large → `payload-too-large`, non retriable.
   - **Unit** (`lib/push/send-with-retry.test.ts`) :
     - 3 retries respectés.
     - Backoff exponentiel + jitter (mock setTimeout).
     - `retriable: false` → 0 retry.
     - `Retry-After` respecté.
   - **Unit** (`lib/notifications/resolve-recipients.test.ts`) :
     - Filtres paroisses, paroissesContrib, notifPref, archived.
     - Limite 5000 dépassée → throw.
   - **Integration** (`tests/integration/push-send.test.ts`) avec Payload :
     - 5 users dont 2 avec subscription, 1 archived, 2 avec notifPref off → 1 destinataire.
     - 1 expired → cleanup pushSubscription = null.
   - **E2E cron** (`tests/integration/cron-push-cleanup.test.ts`) :
     - Endpoint sans token → 401.
     - Endpoint avec token → response 200 `{ scanned, cleaned }`.

10. **AC-10 — Compatibilité Cloudflare Workers** :
    - `web-push` n'est **pas compatible CF Workers Edge runtime** (utilise `crypto` Node + `https` module).
    - Solution : route `/api/push/send` configurée avec `export const runtime = 'nodejs'` (Next.js opt-out edge per route, supporté par `@cloudflare/next-on-pages` v1.13+).
    - Vérifier dans CI que le build CF passe et que la route route bien vers Node runtime.
    - Documenter dans `docs/architecture/push-notifications.md` le choix runtime.

11. **AC-11 — Backpressure** :
    - Si l'endpoint reçoit > 100 requêtes simultanées → `503 { error: 'overloaded' }` (semaphore in-memory module-scope `lib/push/concurrency.ts` avec `p-limit`).
    - Limite inflight : 100 fan-outs simultanés (un fan-out = 1 batch de 50). Au-delà : queue jusqu'à 200, après quoi 503.

## Tasks / Subtasks

- [ ] **Task 1 — Implémentation `web-push` réelle** (AC #1, #10)
  - [ ] 1.1 Installer `web-push` (server-only) + `@types/web-push`.
  - [ ] 1.2 Réécrire `lib/push/send-push.ts` avec mapping erreurs strict.
  - [ ] 1.3 `runtime = 'nodejs'` sur la route `/api/push/send`.
  - [ ] 1.4 Lazy-load + cache VAPID keys.

- [ ] **Task 2 — Retry exponentiel** (AC #2)
  - [ ] 2.1 `lib/push/send-with-retry.ts` (backoff + jitter).
  - [ ] 2.2 Respect Retry-After (clamp 60 s).

- [ ] **Task 3 — Resolve recipients** (AC #4)
  - [ ] 3.1 `lib/notifications/resolve-recipients.ts`.
  - [ ] 3.2 Migration index `(paroisse, archived)` si manquante.
  - [ ] 3.3 Limite 5000 + erreur typée `RecipientLimitExceeded`.

- [ ] **Task 4 — Endpoint `/api/push/send`** (AC #3, #5, #11)
  - [ ] 4.1 Auth Bearer interne.
  - [ ] 4.2 Validation Zod targets + payload.
  - [ ] 4.3 Fan-out batch 50 + `Promise.allSettled`.
  - [ ] 4.4 Cleanup automatique sur `expired`/`invalid`.
  - [ ] 4.5 Backpressure semaphore p-limit.

- [ ] **Task 5 — Cron cleanup** (AC #6)
  - [ ] 5.1 `app/api/cron/push-cleanup/route.ts` (POST, runtime nodejs).
  - [ ] 5.2 Auth Bearer.
  - [ ] 5.3 Stratégie cleanup based on logs OR re-send dry-run (justifier choix dans dev notes).
  - [ ] 5.4 Limite 500/run.

- [ ] **Task 6 — Brancher `enqueueNotification`** (AC #7)
  - [ ] 6.1 Réécrire `lib/notifications/notification-queue.ts` avec POST interne.
  - [ ] 6.2 Conserver signature `Promise<void>` (pas de breaking change hooks Epic 2/3/4).

- [ ] **Task 7 — Tests** (AC #9)
  - [ ] 7.1 Unit send-push (5 cas erreur).
  - [ ] 7.2 Unit retry (4 cas).
  - [ ] 7.3 Unit resolve-recipients (6 cas).
  - [ ] 7.4 Integration push-send.
  - [ ] 7.5 Integration cron cleanup.

- [ ] **Task 8 — Documentation** (AC #8, #10)
  - [ ] 8.1 ADR : log structuré vs collection audit.
  - [ ] 8.2 ADR : runtime nodejs sur /api/push/send.
  - [ ] 8.3 Mettre à jour `docs/architecture/push-notifications.md`.

## Dev Notes

### Pourquoi `web-push` et pas une lib alternative ?

- `web-push` est la lib de référence (maintenue par GoogleChromeLabs).
- Pas d'alternative edge-native sérieuse en 2026 (les ports CF Workers existants sont bug ou abandonnés).
- → On accepte le coût d'un runtime Node.js pour cette route uniquement (le reste du site reste edge).

### Gestion VAPID keys absentes (preview/dev)

```ts
let vapidConfigured: boolean | null = null

function ensureVapidConfigured() {
  if (vapidConfigured === null) {
    try {
      const keys = getVapidKeys()
      webpush.setVapidDetails(keys.subject, keys.publicKey, keys.privateKey)
      vapidConfigured = true
    } catch {
      vapidConfigured = false
    }
  }
  return vapidConfigured
}
```

Si pas configuré → `sendPush` retourne `{ ok: false, reason: 'invalid', retriable: false }` + log `warn` + ne plante pas le hook appelant.

### Anatomie du fan-out

```ts
// /api/push/send route handler
const recipients = await resolveRecipients(payload, targets)
const BATCH = 50
const results: SendPushResult[] = []

for (let i = 0; i < recipients.length; i += BATCH) {
  const batch = recipients.slice(i, i + BATCH)
  const settled = await Promise.allSettled(
    batch.map(async (user) => {
      const r = await sendPushWithRetry(user.pushSubscription, payloadFor(user))
      if (!r.ok && (r.reason === 'expired' || r.reason === 'invalid')) {
        await req.payload.update({
          collection: 'utilisateurs',
          id: user.id,
          data: { pushSubscription: null },
          context: { skipNotificationHook: true },
        }).catch(err => logger.error({ err, userId: user.id }, 'push cleanup failed'))
      }
      return { userId: user.id, result: r }
    }),
  )
  results.push(...settled.map(s => s.status === 'fulfilled' ? s.value : { error: s.reason }))
}
```

### Backpressure simple

```ts
import pLimit from 'p-limit'
const limit = pLimit(100)
// dans le handler : await limit(() => doFanOut(...))
// Si > 200 queue → renvoie 503 immédiatement
```

### Pourquoi `runtime = 'nodejs'` ?

- `web-push` requiert `crypto.createSign('RSA-SHA256')` Node-natif (l'edge runtime CF Workers n'a pas tout `node:crypto`).
- Documenté ADR + référencé dans `wrangler.toml` (config nodejs_compat).
- Coût : cold start ~+200 ms — acceptable pour une route interne appelée par hooks.

### Pièges à éviter

- ❌ Ne **PAS** importer `web-push` depuis un fichier qui peut finir bundlé client (vérifier que `lib/push/send-push.ts` n'est jamais référencé depuis un Server Component → impossible si on est rigoureux : c'est uniquement via la route `/api/push/send`).
- ❌ Ne **PAS** retry les `400`/`403`/`410` (payload corrompu / VAPID mismatch / expired — irrécupérable).
- ❌ Ne **PAS** bloquer le hook appelant : `enqueueNotification` retourne `Promise<void>` après le fire-and-forget POST.
- ❌ Ne **PAS** logger la subscription complète dans les errors — uniquement `endpointHash`.
- ❌ Ne **PAS** dépasser ~3 kB de payload push (FCM limite ~4 kB chiffré, mais on garde de la marge pour le chiffrement).
- ⚠️ Le cron `push-cleanup` peut être désactivé temporairement si la stratégie change — documenter clairement dans le runbook.

### Project Structure Notes

```
lib/push/
  send-push.ts                  (réécrit — implémentation web-push)
  send-with-retry.ts            (nouveau)
  concurrency.ts                (nouveau — p-limit)
lib/notifications/
  notification-queue.ts         (réécrit — POST /api/push/send)
  resolve-recipients.ts         (nouveau)
app/api/push/send/route.ts      (nouveau — runtime nodejs)
app/api/cron/push-cleanup/route.ts  (nouveau — runtime nodejs)
docs/architecture-decisions.md  (modifié — ADR runtime nodejs + log audit)
migrations/                     (nouveau — idx_users_paroisse_archived si manquant)
tests/unit/lib/push/
  send-push.test.ts
  send-with-retry.test.ts
tests/unit/lib/notifications/
  resolve-recipients.test.ts
  notification-queue.test.ts
tests/integration/
  push-send.test.ts
  cron-push-cleanup.test.ts
```

### References

- [Source: lib/push/send-push.ts (stub story 2.12)]
- [Source: lib/notifications/notification-queue.ts (stub story 2.12)]
- [Source: crons/index.ts — cron `0 3 * * *` push-cleanup]
- [Source: lib/push/vapid.ts]
- [Source: hooks/notifyModerationWorkflow.ts (story 2.3)]
- [Source: hooks/notifyVieParoissePublished.ts (story 2.12)]
- [Source: lib/notifications/push-missions.ts (story 4.8 — utilise sendPush)]
- [npmjs/web-push @ ^3.6]
- [Web Push Protocol — RFC 8030]

### Library/Framework Requirements

- `web-push@^3.6` (server, runtime nodejs).
- `@types/web-push`.
- `p-limit@^5` (concurrency).

### Testing Requirements

- Vitest unit : mocks complets `web-push`.
- Vitest integration : Payload local + serveur Next.js test.
- Performance : run un fan-out 1000 users en local → vérifier ≤ 30 s.

## Security Requirements

- **Auth interne CRON_INTERNAL_TOKEN** sur `/api/push/send` et `/api/cron/push-cleanup` — bearer obligatoire, comparaison à temps constant (`crypto.timingSafeEqual`).
- **Allowlist runtime** : importing `web-push` dans un Client Component → CI fail (lint rule `no-restricted-imports` sur `'use client'` files via `eslint-plugin-import`).
- **Payload sanitization** : `title` et `body` truncés à 50/120 chars + filtrés HTML/markdown (jamais d'injection vers le SW handler).
- **PII** : aucune subscription complète en log, hash 12 char uniquement.
- **DDoS** : backpressure 100 inflight + queue 200 → 503.
- **CSRF** : N/A (auth bearer interne, pas de cookies).
- **Secret rotation VAPID** : changer les keys n'expose pas — la prochaine `subscribe()` échouera et le cleanup nettoiera. Documenté dans runbook story 5.1.

## Performance Budget

- `sendPush` p95 ≤ **800 ms** (1 envoi web-push, sans retry).
- `sendPushWithRetry` p99 ≤ **6 s** (3 retries dans le pire cas).
- `/api/push/send` 100 destinataires p95 ≤ **5 s**.
- `/api/push/send` 1000 destinataires p95 ≤ **30 s**.
- `/api/cron/push-cleanup` 500 subs p95 ≤ **15 s**.
- Cleanup atomique par user : 1 query update (≤ 30 ms).

## Observability Requirements

- Log Pino `info` `push.send` : `{ userId, statusCode, retries, durationMs }`.
- Log Pino `info` `push.send.fanout.summary` : `{ total, sent, failed, expired, cleanupCount, durationMs }`.
- Log Pino `warn` `push.send.failed` : `{ userId, reason, retries, statusCode }`.
- Log Pino `error` `push.send.exception` : `{ err, userId? }`.
- Sentry capture sur `error` (rate limit Sentry : 1 / minute / err.kind).
- Plausible event `Push Sent` (côté serveur via API) — par jour : aggregate `{ paroisseSlug, type, count }`.
- Dashboard Logtail : query `op:push.send.* p95 over 7d` + `expired_rate over 7d`.

## Quality Gates (Definition of Done)

**Code & Build**
- [ ] `pnpm lint` 0 erreur, 0 warning
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass (route push/send en runtime nodejs détectée)
- [ ] `gitleaks` 0 secret
- [ ] `web-push` n'apparaît dans **aucun** chunk client (vérifier le manifest webpack)

**Tests & Coverage**
- [ ] `pnpm test` 100 % vert
- [ ] Coverage ≥ **90 %** sur `lib/push/**` et `lib/notifications/notification-queue.ts`, `resolve-recipients.ts`
- [ ] Stress test 1000 destinataires : ≤ 30 s en local
- [ ] Test backpressure : 110 fan-outs simultanés → 1 503

**Compatibilité hooks existants**
- [ ] `hooks/notifyModerationWorkflow.ts` (story 2.3) fonctionne sans modification
- [ ] `hooks/notifyVieParoissePublished.ts` (story 2.12) idem
- [ ] `lib/notifications/push-missions.ts` (story 4.8) idem
- [ ] Snapshot des signatures stub story 2.12 → identique

**Sécurité**
- [ ] Token cron `crypto.timingSafeEqual`
- [ ] Aucun endpoint complet en log (regex grep + assertion test)
- [ ] Lint rule no-import `web-push` dans Client Components

**Architecture**
- [ ] ADR runtime nodejs documenté
- [ ] ADR log structuré vs collection audit documenté
- [ ] `docs/architecture/push-notifications.md` mis à jour avec diagramme retry + cleanup

**Documentation**
- [ ] PR : graphique tracé d'un fan-out 100 destinataires
- [ ] Story : `Completion Notes`, `File List`, `Change Log` remplis

## Dev Agent Record

### Agent Model Used
_À remplir par l'agent (Kimi 2.6)_

### Debug Log References
_À remplir_

### Completion Notes List
- [ ] Fichiers commités : oui / non _(Accord 6)_

### File List
**Nouveaux fichiers :** _À remplir_
**Fichiers modifiés :** _À remplir_

### Review Findings
_À remplir lors de la revue par Kimi 2.6_

## Change Log
- 2026-05-10 : Story créée pour Epic 5.
