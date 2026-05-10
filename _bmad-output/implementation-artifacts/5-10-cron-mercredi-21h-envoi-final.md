# Story 5.10 : Cron mercredi 21h — envoi digest final si validé (fan-out + tracking + retry)

Status: backlog

## Story

En tant que **système de digest hebdomadaire**,
je veux **qu'un cron mercredi 21h00 envoie le digest hebdo à tous les destinataires opt-in si — et seulement si — le run a été `validated` par un humain (story 5.9), avec un fan-out résilient (batches, retry exponentiel, tracking deliverability via Resend), et un état final clair**,
afin de **livrer chaque semaine 2000+ emails personnalisés sans perte ni double-envoi, et observer la performance pour itérer**.

## Acceptance Criteria

1. **AC-1 — Cron `/api/cron/newsletter-send`** :
   - Endpoint référencé dans `crons/index.ts` (`0 21 * * 3`, mercredi 21h00 Europe/Paris).
   - Auth `Authorization: Bearer ${CRON_INTERNAL_TOKEN}` (timing-safe).
   - Runtime `nodejs` (Resend SDK).
   - Idempotence : si `DigestRun.status === 'sent'` pour la weekISO courante → `200 { ok: true, action: 'already_sent' }`.

2. **AC-2 — Garde de validation** :
   - Lookup `DigestRun` pour weekISO courant.
   - Si pas trouvé → `200 { ok: true, action: 'no_run', reason: 'cron_compose_skipped' }` + log warn.
   - Si status === `composing` → `200 { ok: true, action: 'still_composing', runId }` + log error (anomalie).
   - Si status === `cancelled` → `200 { ok: true, action: 'cancelled' }` + log info avec reason.
   - Si status === `awaiting_validation` :
     - Si `Settings.digestAutoValidateAfterHours > 0` ET `composedAt + h <= now` → auto-validate (`status='validated'`, `validatedBy=null`, log `digest.auto_validated`).
     - Sinon → log error « digest non validé, skip envoi » + notif in-app urgent à tous super-admins + return `200 { ok: true, action: 'skipped_unvalidated' }`.
   - Si status === `validated` → procéder à l'envoi.

3. **AC-3 — Préparation des destinataires** :
   - `getDigestRecipients(payload)` (story 5.5) → liste 2000 max.
   - Filtre additionnel : `notifPrefs.digestEmail.enabled === true` ET `emailDigestOptIn === true` ET `archived !== true`.
   - **Exclure** les emails dans `NewsletterSubscribers` avec status `bounced` ou `unsubscribed` (cohérence cross-collection — story 5.7).
   - **Snapshot recipientsCount** sur `DigestRun` avant envoi.

4. **AC-4 — Fan-out batché** :
   - Batches de **50 destinataires** envoyés en parallèle via `Promise.allSettled`.
   - Inter-batch : pause **500 ms** (anti rate-limit Resend). Resend free/pro limite 10 req/s — 50/batch * 1/0.5s = 100 req/s ; ajuster selon le plan.
   - Pour chaque destinataire :
     1. `renderDigest(snapshot, recipient)` (story 5.5).
     2. Si `isEmpty` après personnalisation → skip + log.
     3. `resend.emails.send({ from, to, subject, html, text, headers: { 'List-Unsubscribe': ..., 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' }, tags: [{ name: 'campaign', value: 'digest-week' }, { name: 'weekISO', value: weekISO }] })`.
     4. Tracking : on stocke le `messageId` retourné par Resend dans une table `DigestDeliveries` (id, runId, userId, messageId, status, sentAt) pour cross-référencer avec webhooks.

5. **AC-5 — Retry strategy** :
   - Erreur Resend `429 rate_limited` → retry avec backoff `[2s, 8s, 30s]` + respect Retry-After.
   - Erreur Resend `5xx` → retry idem.
   - Erreur Resend `4xx` (pas 429) → no retry, log + count `failed`.
   - Erreur réseau (timeout 15s) → retry idem 5xx.
   - Limite : 3 retries max par destinataire.
   - Le batch entier ne fail jamais à cause d'un destinataire — `Promise.allSettled`.

6. **AC-6 — Tracking webhook Resend** :
   - Endpoint `POST /api/webhook/resend` (story 5.7 ou cette story) reçoit events `delivered`, `opened`, `clicked`, `bounced`, `complained`.
   - Vérification signature HMAC (`Resend-Signature`).
   - Lookup `DigestDeliveries` par `messageId` → update `status`, `deliveredAt`, `openedAt`, `bouncedAt`.
   - Sur `bounced` 2x consécutifs → mark user `notifPrefs.digestEmail.enabled = false` automatiquement + log `digest.auto_disable_bounce`.
   - Sur `complained` → mark user `digestEmail.enabled = false` + `emailDigestOptIn = false` immédiatement.

7. **AC-7 — État final du DigestRun** :
   - Après le fan-out :
     - Update `DigestRun` avec `status: 'sent'`, `sentAt`, `successCount`, `errorCount`, `recipientsCount`.
     - Si `errorCount > recipientsCount * 0.1` (> 10 % failed) → status `error` + Sentry alert + notif in-app urgent super-admins.
   - Stocker un **résumé** des erreurs (top 10 reasons) dans `DigestRun.errorSummary: json`.

8. **AC-8 — Notification interne post-envoi** :
   - Créer une notification in-app type `systeme` pour tous les super-admins :
     - Title : « Digest envoyé : {successCount}/{recipientsCount} ».
     - URL : `/admin/digest/<runId>`.

9. **AC-9 — Tests** :
   - **Unit** `app/api/cron/newsletter-send/route.test.ts` :
     - Auth bearer.
     - Idempotence sent.
     - Garde awaiting_validation → skip.
     - Garde cancelled → skip.
     - Garde validated → envoi.
     - Auto-validate après N heures si configuré.
   - **Unit** Fan-out :
     - 100 destinataires → 2 batches.
     - 1 erreur 429 → retry réussit au 2e essai.
     - 1 erreur 4xx no retry.
     - Inter-batch pause respectée (mock setTimeout).
   - **Unit** Webhook Resend :
     - Signature invalide → 401.
     - Bounced 2x → user disabled.
     - Complained → user disabled immédiatement.
   - **Integration** : seed validated DigestRun + 5 users → run cron → 5 emails sent (mock Resend) → DigestRun status sent + DigestDeliveries 5 entries.
   - **Performance** : 500 destinataires en local mock ≤ 60 s.

10. **AC-10 — Observability dashboard** :
    - Logs structurés :
      - `digest.send.start` : `{ runId, weekISO, recipientsCount }`.
      - `digest.send.batch.done` : `{ runId, batchIndex, success, failed }`.
      - `digest.send.done` : `{ runId, total, success, failed, durationMs }`.
      - `digest.send.error` : `{ runId, err }`.
      - `digest.delivered` (webhook) : `{ runId, userId }`.
      - `digest.bounced` (webhook).
      - `digest.opened` (webhook).
    - Métrique :
      - `digest.send.success_rate` (target ≥ 95 %).
      - `digest.send.bounce_rate` (target ≤ 2 %).
      - `digest.send.duration_p95` (target ≤ 90 s pour 2000).
    - Plausible event `Digest Sent` (server, 1 par run).

## Tasks / Subtasks

- [ ] **Task 1 — Endpoint cron send** (AC #1, #2, #3)
  - [ ] 1.1 `app/api/cron/newsletter-send/route.ts` (runtime nodejs).
  - [ ] 1.2 Auth bearer + idempotence.
  - [ ] 1.3 Garde validation status.
  - [ ] 1.4 Auto-validate fallback.

- [ ] **Task 2 — Fan-out + retry** (AC #4, #5)
  - [ ] 2.1 `lib/notifications/send-digest-batch.ts`.
  - [ ] 2.2 Promise.allSettled batch 50.
  - [ ] 2.3 Inter-batch pause 500 ms.
  - [ ] 2.4 Retry exponentiel 3x.

- [ ] **Task 3 — Tracking deliveries** (AC #4, #6)
  - [ ] 3.1 Collection `DigestDeliveries` (id, runId, userId, messageId, status, dates).
  - [ ] 3.2 Migration.
  - [ ] 3.3 Webhook handler Resend (signature + status mapping).
  - [ ] 3.4 Auto-disable on bounce 2x / complained.

- [ ] **Task 4 — État final + notif** (AC #7, #8)
  - [ ] 4.1 Update DigestRun status sent/error.
  - [ ] 4.2 ErrorSummary.
  - [ ] 4.3 Notification in-app super-admins.
  - [ ] 4.4 Sentry alert si > 10 % erreurs.

- [ ] **Task 5 — Tests** (AC #9)
  - [ ] 5.1 Unit cron route.
  - [ ] 5.2 Unit fan-out.
  - [ ] 5.3 Unit webhook.
  - [ ] 5.4 Integration end-to-end.
  - [ ] 5.5 Stress 500 destinataires.

- [ ] **Task 6 — Observability** (AC #10)

## Dev Notes

### Pourquoi pas envoyer en parallèle 200 simultané ?

- Resend rate-limit (10 req/s sur free, plus haut sur pro) — fan-out à 200 saturerait + déclencherait 429.
- Batches 50 + pause 500 ms → ~100 req/s soutenu, dans les marges Resend pro.
- Configurable via env `RESEND_BATCH_SIZE` et `RESEND_BATCH_PAUSE_MS` pour adaptation tier.

### Cohérence avec NewsletterSubscribers

- Les bounces / unsubscribes du flow newsletter publique (story 5.7) marquent dans `NewsletterSubscribers`.
- Mais le digest envoie aux **utilisateurs Payload** (collection `Utilisateurs`).
- Croisement par email lowercase : avant chaque envoi, vérifier qu'aucun `NewsletterSubscribers` avec email match n'est `bounced`/`unsubscribed`. Si match → skip envoi user + sync `notifPrefs.digestEmail.enabled = false`.

### Auto-disable on bounce

```ts
async function recordBounce(userId, messageId) {
  await payload.create({ collection: 'digest-deliveries-events', data: { userId, type: 'bounced' }})
  const recentBounces = await payload.count({ collection: 'digest-deliveries-events', where: { and: [{ user: { equals: userId } }, { type: { equals: 'bounced' } }, { createdAt: { greater_than: new Date(Date.now() - 30*24*3600_000) } }]}})
  if (recentBounces.totalDocs >= 2) {
    await payload.update({ collection: 'utilisateurs', id: userId, data: { notifPrefs: { ...prefs, digestEmail: { ...prefs.digestEmail, enabled: false } }, emailDigestOptIn: false }, context: { skipNotificationHook: true }})
    logger.info({ userId }, 'digest.auto_disable_bounce')
  }
}
```

### Pièges à éviter

- ❌ Ne **PAS** ré-envoyer si `DigestRun.status === 'sent'` (idempotence absolue).
- ❌ Ne **PAS** envoyer sans validation humaine (sauf auto-validate explicite).
- ❌ Ne **PAS** dépasser le timeout CF Worker (30 s pour Edge, 30 min pour cron) — pour 2000 destinataires en 90 s, c'est dans les clous via runtime nodejs sur Pages.
- ❌ Ne **PAS** envoyer aux `bounced`/`unsubscribed` (cross-check NewsletterSubscribers).
- ❌ Ne **PAS** logger les emails — uniquement userId / messageId.
- ❌ Ne **PAS** oublier les headers List-Unsubscribe (RFC 8058).
- ⚠️ Si Resend échoue ENTIRELY (panne) → retry tout le run après 30 min ? Non — bloquer + alerte super-admin manuelle (runbook).
- ⚠️ Time zone : weekISO calculé en Europe/Paris (cohérent compose 5.9).

### Project Structure Notes

```
app/api/cron/newsletter-send/route.ts        (nouveau, runtime nodejs)
app/api/webhook/resend/route.ts               (nouveau ou modifié — story 5.7 base)
lib/notifications/
  send-digest-batch.ts                        (nouveau)
  digest-tracking.ts                          (nouveau — webhook handler)
collections/DigestDeliveries.ts               (nouveau)
collections/DigestDeliveryEvents.ts           (nouveau — bounce/complaint history)
migrations/<ts>_digest_deliveries.ts          (nouveau)
docs/runbooks/digest-send-troubleshooting.md  (nouveau)
tests/...
```

### References

- [Source: crons/index.ts — `0 21 * * 3` newsletter-send]
- [Source: lib/notifications/compose-digest.ts (story 5.5)]
- [Source: lib/notifications/render-digest.ts (story 5.5)]
- [Source: lib/notifications/digest-recipients.ts (story 5.5)]
- [Source: collections/DigestRuns.ts (story 5.5)]
- [Source: collections/NewsletterSubscribers.ts (story 5.7)]
- [Source: app/api/cron/newsletter-compose/route.ts (story 5.9)]
- [Source: globals/Settings.ts]
- [Source: lib/notifications/create-notification.ts (story 5.3)]
- [Resend API rate limits documentation]
- [RFC 8058 List-Unsubscribe One-Click]

### Library/Framework Requirements

- `resend` (déjà).
- `node:crypto`.

### Testing Requirements

- Vitest unit + integration.
- Mock Resend SDK.
- Stress test 500 destinataires en local.

## Security Requirements

- **Auth bearer cron** strict (timing-safe).
- **Webhook signature** Resend HMAC vérifiée timing-safe.
- **Pas de PII en log** (userId / messageId / counts).
- **Anti-doublon** : idempotence sent + cross-check NewsletterSubscribers.
- **Tags Resend** : `campaign=digest-week, weekISO=...` permettent retracer + bloquer en cas de problème (Resend dashboard).
- **Throttling** : respect rate-limit Resend, fail gracefully si 429 répétés.

## Performance Budget

- `/api/cron/newsletter-send` 200 destinataires p95 ≤ **30 s**.
- `/api/cron/newsletter-send` 2000 destinataires p95 ≤ **120 s** (40 batches × 500 ms + envois ~1 s/batch).
- Webhook Resend p95 ≤ **80 ms**.
- Auto-disable bounce : 1 update Payload ≤ **50 ms**.

## Observability Requirements

- Logs listés AC-10.
- Sentry alert si `errorCount > 10 % * recipientsCount` ou si exception non gérée.
- Plausible : 1 event server `Digest Sent` `{ weekISO, recipientsCount, successRate }`.
- Dashboard Logtail : query `op:digest.send.* over 90d` → graphique success_rate + bounce_rate.

## Quality Gates (Definition of Done)

**Code & Build**
- [ ] `pnpm lint` 0 erreur, 0 warning
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass (route runtime nodejs)
- [ ] `gitleaks` 0 secret

**Tests**
- [ ] `pnpm test` 100 % vert
- [ ] Coverage ≥ **90 %** sur `app/api/cron/newsletter-send`, `lib/notifications/send-digest-batch.ts`, webhook handler.
- [ ] Stress 500 destinataires ≤ 60 s.
- [ ] Garde awaiting_validation testée.
- [ ] Auto-disable bounce testé.

**Sécurité**
- [ ] Auth bearer cron timing-safe.
- [ ] Webhook signature timing-safe.
- [ ] Cross-check NewsletterSubscribers bounced/unsubscribed.
- [ ] List-Unsubscribe headers présents (assert test).

**Resilience**
- [ ] Retry exponentiel testé (429 → success).
- [ ] Promise.allSettled : 1 erreur n'arrête pas le batch.
- [ ] Idempotence sent absolue.

**Observabilité**
- [ ] Logs structurés présents.
- [ ] Sentry alert configurée.
- [ ] Dashboard Logtail documenté.

**Documentation**
- [ ] Runbook `digest-send-troubleshooting.md` complet.
- [ ] PR : graphique d'un fan-out test 100 destinataires.
- [ ] Story : Completion Notes / File List / Change Log.

## Dev Agent Record

### Agent Model Used
_À remplir par Kimi 2.6_

### Debug Log References
_À remplir_

### Completion Notes List
- [ ] Fichiers commités _(Accord 6)_

### File List
_À remplir_

### Review Findings
_À remplir lors de la revue Kimi 2.6_

## Change Log
- 2026-05-10 : Story créée pour Epic 5.
