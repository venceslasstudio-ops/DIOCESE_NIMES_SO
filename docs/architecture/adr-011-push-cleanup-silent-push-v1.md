# ADR-011 — Stratégie de cleanup des abonnements push : silent push (v1)

**Date :** 2026-05-11
**Statut :** Accepté (v1) — Migration v2 prévue post-launch
**Stories impactées :** 5.2, 5-A
**Liens :** `app/api/cron/push-cleanup/route.ts`, `lib/push/send-push.ts`, runbook `docs/runbooks/push-rotation-vapid.md`

---

## Contexte

Les abonnements Web Push se périment au cours du temps :

- L'utilisateur révoque la permission dans son navigateur.
- L'utilisateur désinstalle la PWA (iOS) ou supprime les données du site.
- Le navigateur invalide l'endpoint après une période d'inactivité.
- Le serveur push (FCM Google, Mozilla autopush, Windows Notification Service) retourne `410 Gone` ou `404 Not Found`.

Sans nettoyage, la base accumule des `pushSubscription` morts → fan-out gaspillé en CPU/quota, taux d'erreur push qui ne reflète pas la réalité, métriques d'opt-in faussées.

Deux stratégies sont possibles pour détecter les endpoints morts :

1. **Silent push probing (v1)** — cron quotidien qui envoie un push avec `silent: true` à chaque abonné actif et purge ceux qui retournent `expired` / `invalid`.
2. **Audit log mining (v2)** — chaque envoi push réel logue son résultat dans une collection `PushAuditLog`. Le cron parcourt les logs des 7 derniers jours et purge les endpoints qui ont retourné `expired` / `invalid` au moins une fois.

La story 5.2 (AC-6) décrit la v2 comme l'**alternative préférée** à terme. La v1 a néanmoins été retenue pour l'implémentation initiale.

---

## Décision

**Pour v1, on retient le silent push probing.**

Le cron `POST /api/cron/push-cleanup` (déclenché quotidiennement à 03:00 UTC) :

1. Charge jusqu'à `CLEANUP_LIMIT = 500` utilisateurs avec `pushSubscription != null` et `archived = false`.
2. Envoie à chacun un payload `{ title: '', body: '', silent: true }` via `sendPush()`.
3. Si le résultat est `expired` (`410 Gone`) ou `invalid` (`404 Not Found`), met `pushSubscription = null` avec `context.skipNotificationHook = true`.
4. Logue chaque purge (op `push.cleanup`, `endpointHash` SHA-256 tronqué — pas de PII).
5. Retourne `{ scanned, cleaned, errors }`.

---

## Alternatives envisagées

### Option A — Silent push (retenue v1)

**Pour :**

- Implémentation simple : réutilise `sendPush()` existant, pas de schéma audit log dédié.
- Détection exhaustive : chaque endpoint est testé à chaque run, pas de dépendance à un trafic push récent.
- Latence purge ≤24h.

**Contre :**

- Coûte N envois push/jour vers les serveurs FCM/Mozilla/WNS (N ≤ 500 dans la v1).
- Un push `silent: true` peut quand même réveiller brièvement le service worker (iOS notamment) — impact batterie marginal.
- Si l'utilisateur a configuré des restrictions de notif (mode Focus iOS, "Ne pas déranger"), un silent push est ignoré silencieusement — pas d'erreur, pas de purge. Ces endpoints restent en base jusqu'au prochain envoi non-silencieux qui retournera 410.

### Option B — Audit log mining (v2 prévue)

**Pour :**

- Aucun envoi push supplémentaire — économie de quota.
- Aucun risque de réveil SW.
- Couvre les vrais cas (les endpoints qui posent problème lors d'envois réels).

**Contre :**

- Requiert une collection `PushAuditLog` ou table dédiée avec rétention 7-30j.
- Schéma + migration + lib utility supplémentaires.
- Si un endpoint n'a pas reçu de push depuis X jours, il reste en base sans être validé. Compensable avec un fan-out périodique de notif système faible-importance (ex: digest hebdo).

### Option C — Lazy cleanup uniquement (rejetée)

Purge uniquement lors d'un envoi réel qui retourne `expired/invalid`. Avantage : 0 coût. Inconvénient : taux d'erreur push monte au plafond avant cleanup → métriques pourries pendant 1-2 semaines après un événement de masse (changement OS, nettoyage Chrome).

---

## Conséquences

### Acceptées (v1)

- ≤ 500 silent pushs/jour vers FCM/Mozilla/WNS. Quota négligeable (limite FCM = 1M/jour, autopush = 100k/heure).
- Charge serveur cron : ~10s pour 500 envois séquentiels avec timeout 10s/push (le code n'utilise pas de concurrence dans cleanup — c'est intentionnel pour rester sous l'invocation Worker 30s).
- Log audit minimal via `logger.info({ op: 'push.cleanup', ... })`.

### Risques résiduels

- **Faux positifs** : un endpoint qui retourne `expired` une fois (transient) sera purgé. La probabilité est faible (FCM est consistant sur le code `410`), mais en cas d'incident upstream, on pourrait perdre des abonnements valides. Mitigation : `RECLEANUP_LIMIT = 500` borne la casse à 500/jour max.
- **iOS Mode Focus** : un endpoint actif mais "silencé" par l'utilisateur restera en base sans être purgé, jusqu'à un push réel.

### Conditions de migration vers v2

La v2 sera mise en place quand **l'une** de ces conditions est remplie :

1. Le volume de silent pushs dépasse 5 000/jour (limite ressentie sur le quota FCM).
2. Un incident révèle des purges fausses-positives massives.
3. La collection `PushAuditLog` est créée pour d'autres besoins (analytics push delivery, traçabilité RGPD).

Implémentation v2 prévue :

- Collection `PushAuditLog` (user, endpointHash, ts, statusCode, reason, retryAttempt).
- Hook `afterPushSend` dans `sendPush()` qui crée une entrée.
- Cron `push-cleanup` lit `PushAuditLog` sur fenêtre 7j, purge users avec ≥3 occurrences `expired/invalid` consécutives sans `delivered` intermédiaire.
- Rétention `PushAuditLog` 30j.
- Le silent push probing reste disponible derrière un flag `PUSH_CLEANUP_STRATEGY=silent|audit-log` (par défaut `audit-log` en v2).

---

## Validation

- Le code v1 est testé : `tests/unit/api/cron/cron-push-cleanup.test.ts` couvre les cas `expired`, `invalid`, `ok`, `network`.
- Le runbook `docs/runbooks/push-rotation-vapid.md` mentionne la stratégie de cleanup en cas de rotation de clés.
- La migration v2 sera tracée par une story dédiée dans Epic 8 ou Epic 9 (TBD selon priorisation post-launch).

---

_ADR rédigé le 2026-05-11 dans le cadre de la story 5-A (clôture Epic 5)._
