# Story 5.1 : Subscription Web Push (`/api/push/subscribe`) + storage `pushSubscription` user

Status: backlog

## Story

En tant que **paroissien connecté souhaitant recevoir des notifications de ma paroisse**,
je veux **pouvoir activer les notifications push depuis mon navigateur ou ma PWA installée**,
afin de **recevoir en temps réel les annonces, homélies, événements et missions qui m'intéressent — sans avoir à ouvrir l'application**.

Cette story pose **la couche subscription/désabonnement** côté client + serveur. Elle ne traite pas l'envoi (story 5.2), ni la composition des notifications (story 5.8).

## Acceptance Criteria

1. **AC-1 — Endpoint `POST /api/push/subscribe`** :
   - Body JSON : `{ subscription: PushSubscriptionJSON, userAgent?: string }` (le type `PushSubscriptionJSON` est le format natif Web Push : `{ endpoint, keys: { p256dh, auth }, expirationTime: null | number }`).
   - Authentification obligatoire : `getCurrentUser()` (story 1.4). Sans session → `401`.
   - Validation Zod stricte (`lib/notifications/push-subscribe-schema.ts`) :
     - `endpoint` URL valide commençant par `https://` (FCM, Mozilla autopush, WNS).
     - `keys.p256dh` base64url, longueur attendue 87-88 caractères.
     - `keys.auth` base64url, longueur 22-24 caractères.
     - Tout payload non conforme → `400` avec body `{ error, issues }`.
   - Persistance : update du document `utilisateurs` (`req.payload.update`) → champ `pushSubscription` (json).
   - **Idempotence** : si l'utilisateur réabonne avec le **même endpoint** → renvoyer `200 { ok: true, action: 'unchanged' }` sans toucher à la DB. Si endpoint différent → remplacer + `200 { ok: true, action: 'updated' }`. Premier abonnement → `201 { ok: true, action: 'created' }`.
   - Rate-limiter `lib/rate-limit/kv.ts` : `5 requêtes / 60 s / userId` (clé `push_subscribe:<userId>`). Au dépassement → `429` + header `Retry-After`.

2. **AC-2 — Endpoint `POST /api/push/unsubscribe`** :
   - Body JSON optionnel : `{ endpoint?: string }` (si présent, vérifier qu'il correspond à la subscription stockée — sinon `409`).
   - Auth obligatoire. Update `pushSubscription: null` du user courant.
   - Toujours idempotent : `200 { ok: true }` même si l'utilisateur n'avait pas de subscription.
   - Rate-limiter : `5 requêtes / 60 s / userId`.

3. **AC-3 — Endpoint `GET /api/push/vapid-public-key`** :
   - Retourne `{ publicKey: string }` (clé VAPID publique extraite via `getVapidPublicKey()` — `lib/push/vapid.ts`).
   - Cache CDN : `Cache-Control: public, max-age=3600, s-maxage=86400`.
   - Pas d'auth requise (clé **publique**).
   - Si clé absente en env → `503 { error: 'push_unavailable' }` (jamais 500 — c'est un état attendu si VAPID pas provisionné — voir story 1.14).

4. **AC-4 — Hook React `usePushSubscription`** (`lib/push/use-push-subscription.ts`, `'use client'`) qui expose :
   ```ts
   {
     status: 'idle' | 'unsupported' | 'denied' | 'granted' | 'subscribing' | 'subscribed' | 'unsubscribing' | 'error',
     isSupported: boolean,
     permission: NotificationPermission,
     subscription: PushSubscription | null,
     subscribe: () => Promise<{ ok: true } | { ok: false; reason: string }>,
     unsubscribe: () => Promise<{ ok: true } | { ok: false; reason: string }>,
     error: Error | null,
   }
   ```
   - `isSupported` = `'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window`.
   - Sur iOS Safari **non installé en PWA** : `isSupported === false` (la Web Push n'est dispo que dans la PWA installée). Détection : `'standalone' in navigator && (navigator as any).standalone === false` ou `!matchMedia('(display-mode: standalone)').matches` sur user-agent iOS → renvoyer `status: 'unsupported'` et message dédié (story 5.6 prendra le relais).
   - `subscribe()` :
     1. `Notification.requestPermission()` → si `denied` → status `denied`.
     2. `navigator.serviceWorker.ready` → `pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(publicKey) })`.
     3. POST `/api/push/subscribe` avec la subscription serializée (`subscription.toJSON()`).
   - Pas de re-render de la navbar (cf. CLAUDE.md) — le hook ne stocke pas dans un context global, juste un local state.

5. **AC-5 — Composant `<PushOptInButton />`** (`components/push/push-opt-in-button.tsx`) :
   - Utilisé dans `/parametres` (story 6.3) et bandeau optionnel du centre de notifications (story 5.3).
   - Rendu conditionnel selon `status` :
     - `idle` (jamais demandé) → bouton `<Button>Activer les notifications</Button>` qui appelle `subscribe()`.
     - `granted + subscribed` → bouton `Désactiver les notifications` + texte de statut.
     - `denied` → message « Notifications bloquées dans le navigateur — pour les réactiver, ouvre les réglages du site ».
     - `unsupported` (iOS non-installé) → renvoie `null` (le bandeau iOS de la story 5.6 prend le relais).
     - `subscribing` / `unsubscribing` → bouton `disabled` + spinner accessible (`aria-busy`).
   - Conformité a11y : `aria-pressed` reflète l'état d'abonnement, focus ring visible (token `--focus-ring`), texte lisible avec contraste 7:1 (cf. `design.md`).

6. **AC-6 — Service worker** (`public/sw.js`, étendu — fichier de base story 1.12) :
   - Listener `'push'` : `event.data.json()` → `self.registration.showNotification(title, { body, icon, badge, tag, data, vibrate, renotify, actions })`.
   - Listener `'notificationclick'` : `event.notification.close()` puis `clients.openWindow(event.notification.data.url)` — réutilise un onglet existant si déjà ouvert (`clients.matchAll({ type: 'window' })` puis `client.focus()` si l'origin matche).
   - Listener `'pushsubscriptionchange'` (Chromium / FCM rotation) : tente `pushManager.subscribe()` puis POST `/api/push/subscribe` avec la nouvelle subscription. Pas de blocage — `event.waitUntil(...)`.
   - Tag groupage : `tag = 'paroisse-' + payload.type + '-' + payload.paroisseSlug` → empêche les notifications doublons d'écraser silencieusement (sauf si volontaire — `renotify: true`).

7. **AC-7 — Stockage Payload — pas de duplication** :
   - Le champ `pushSubscription` (json) du user existe déjà (collection `Utilisateurs`, story 1.7). **Ne pas créer de collection séparée.**
   - Cas multi-device (mobile + desktop) : pour la v1, **un seul device par utilisateur** (la dernière subscription écrase la précédente). TODO Epic 5+ (référencé dans `docs/architecture-decisions.md`) : migrer vers une collection `PushSubscriptions` (1 user → N devices) **uniquement** si l'usage le justifie post-launch.
   - Lors d'un `subscribe` qui remplace une subscription précédente, journaliser un event `push_subscription_replaced` avec `oldEndpointHash` et `newEndpointHash` (SHA-256 truncé 12 char — pas l'endpoint en clair).

8. **AC-8 — Sécurité endpoints** :
   - CSRF : tous les POST/DELETE passent par le middleware Next.js qui vérifie `Origin === SITE_URL` (cf. story 1.16). Pour les API critiques, ajout d'une **double vérification** : si `Origin` absent ou mismatch → `403`.
   - PII zero-leak : ne **jamais** logger l'endpoint complet ni les clés `p256dh` / `auth` — uniquement un `endpointPrefix` (40 char) ou un hash court.
   - Pas de SDK third-party (`web-push` est server-only — mais cette story ne l'utilise pas, c'est pour la story 5.2).

9. **AC-9 — Tests** :
   - **Unit** (`tests/unit/api/push-subscribe.test.ts`) :
     - 401 si non authentifié.
     - 400 si schema invalide (endpoint http://, keys malformées).
     - 201 / 200 / 200 selon `created` / `updated` / `unchanged`.
     - Idempotence : 2 requêtes identiques → 1 seule update DB.
     - 429 après 5 requêtes < 60 s.
     - Aucun champ sensible dans le log.
   - **Unit** (`lib/push/use-push-subscription.test.ts`) — mock `navigator.serviceWorker` + `Notification` + `fetch` :
     - `subscribe()` happy path.
     - `denied` permission.
     - `unsupported` iOS non-installé.
     - Erreur réseau → `status: 'error'` sans throw.
   - **Integration** (`tests/integration/push-flow.test.ts`) avec Payload local :
     - Subscribe → user.pushSubscription rempli.
     - Unsubscribe → user.pushSubscription null.
   - **Playwright** (`tests/e2e/push-opt-in.spec.ts`) — Chromium (WebKit skipé : Safari ne supporte pas les permissions de test pure, on documente) :
     - Mock `Notification.permission` → `granted`, mock `pushManager.subscribe()` → fake subscription.
     - Click bouton → fetch `/api/push/subscribe` → bouton passe à « Désactiver ».

10. **AC-10 — Documentation** :
    - `docs/architecture/push-notifications.md` : flow subscribe / send / cleanup, schéma Mermaid (browser → SW → /api/push/subscribe → Payload → /api/push/send → FCM).
    - `ENV.md` : variables VAPID décrites (générées via `npx web-push generate-vapid-keys`).
    - `docs/runbooks/push-rotation-vapid.md` : procédure de rotation des clés VAPID (rare — invalide toutes les subscriptions, doit être annoncé en bandeau 2 semaines avant).

## Tasks / Subtasks

- [ ] **Task 1 — Schémas Zod et helpers** (AC #1, #2, #3, #8)
  - [ ] 1.1 `lib/notifications/push-subscribe-schema.ts` : `pushSubscriptionSchema`, `unsubscribeSchema`.
  - [ ] 1.2 Helpers : `urlBase64ToUint8Array`, `hashEndpoint(endpoint)` (SHA-256 truncé 12 char) dans `lib/push/utils.ts`.

- [ ] **Task 2 — Endpoints API** (AC #1, #2, #3)
  - [ ] 2.1 `app/api/push/subscribe/route.ts` (POST) — auth, validation, idempotence, rate-limit, log.
  - [ ] 2.2 `app/api/push/unsubscribe/route.ts` (POST) — auth, idempotent.
  - [ ] 2.3 `app/api/push/vapid-public-key/route.ts` (GET) — cache CDN, 503 si manquant.
  - [ ] 2.4 Vérification CSRF via Origin.

- [ ] **Task 3 — Service worker push handlers** (AC #6)
  - [ ] 3.1 Étendre `public/sw.js` avec `push`, `notificationclick`, `pushsubscriptionchange`.
  - [ ] 3.2 `clients.matchAll` + `focus()` pour réutiliser onglet existant.
  - [ ] 3.3 `tag` + `renotify` configuration.

- [ ] **Task 4 — Hook React `usePushSubscription`** (AC #4)
  - [ ] 4.1 `lib/push/use-push-subscription.ts` (`'use client'`).
  - [ ] 4.2 Détection support + iOS non-PWA → `unsupported`.
  - [ ] 4.3 `subscribe()` / `unsubscribe()` avec gestion erreurs.

- [ ] **Task 5 — Composant `<PushOptInButton />`** (AC #5)
  - [ ] 5.1 `components/push/push-opt-in-button.tsx`.
  - [ ] 5.2 États visuels (idle/subscribing/subscribed/denied/unsupported).
  - [ ] 5.3 A11y `aria-pressed`, `aria-busy`.

- [ ] **Task 6 — Tests** (AC #9)
  - [ ] 6.1 Unit API (10+ cas).
  - [ ] 6.2 Unit hook (5+ cas).
  - [ ] 6.3 Integration Payload subscribe/unsubscribe.
  - [ ] 6.4 Playwright opt-in Chromium.

- [ ] **Task 7 — Documentation** (AC #10)
  - [ ] 7.1 `docs/architecture/push-notifications.md` + diagramme.
  - [ ] 7.2 ENV.md mise à jour.
  - [ ] 7.3 `docs/runbooks/push-rotation-vapid.md`.

## Dev Notes

### Pourquoi pas de collection `PushSubscriptions` séparée v1 ?

- Une majorité de paroissiens utilisent un seul device principal (téléphone PWA).
- Multiplier les subscriptions multiplie : la complexité des hooks `afterChange` (story 5.8), la pression sur `web-push` (story 5.2), et le risque d'incohérence (un device désabonné, un autre actif).
- Le json `utilisateurs.pushSubscription` est **suffisant** pour MVP. Migration possible si nécessaire — pattern documenté dans `docs/architecture-decisions.md` (ADR à créer dans cette story).

### Détection iOS non-installé en PWA

```ts
const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent)
const isInStandalone =
  ('standalone' in navigator && (navigator as { standalone?: boolean }).standalone === true) ||
  window.matchMedia('(display-mode: standalone)').matches

const isIosNonPwa = isIos && !isInStandalone
// Si isIosNonPwa → status: 'unsupported' (la Web Push iOS exige PWA installée)
```

### Format payload push attendu (cohérent avec story 5.2 et stub `lib/push/send-push.ts`)

```ts
interface PushNotificationPayload {
  title: string         // ≤ 50 chars
  body: string          // ≤ 120 chars
  icon?: string         // /icons/192.png
  badge?: string        // /icons/badge-72.png monochrome
  vibrate?: number[]    // [100, 50, 100]
  tag?: string          // ex: 'annonce-bethleem-123'
  renotify?: boolean
  data?: { url: string; [key: string]: unknown }
}
```

### Pièges à éviter

- ❌ Ne **PAS** stocker la subscription en localStorage / cookie — c'est une donnée serveur, pas client (le SW peut la perdre, le serveur la conserve).
- ❌ Ne **PAS** logger l'endpoint complet (PII pseudonymisée — peut révéler l'identifiant FCM/MS du device).
- ❌ Ne **PAS** retourner 500 si VAPID absent — c'est un état attendu en preview/dev sans provisioning. Renvoyer 503 + flag dans la doc.
- ❌ Ne **PAS** appeler `pushManager.subscribe()` sans `userVisibleOnly: true` (Chrome refuse sinon).
- ❌ Ne **PAS** demander la permission **automatiquement** au mount — c'est un anti-pattern UX (user gesture requis + RGPD).
- ⚠️ Sur iOS Safari (PWA installée), la Web Push existe depuis iOS 16.4 — vérifier `'PushManager' in window` même en PWA.
- ⚠️ Le service worker doit être **enregistré avant** d'appeler le hook — vérifier `navigator.serviceWorker.ready`.

### Project Structure Notes

```
app/api/push/
  subscribe/route.ts          (nouveau)
  unsubscribe/route.ts        (nouveau)
  vapid-public-key/route.ts   (nouveau)
components/push/
  push-opt-in-button.tsx      (nouveau)
lib/push/
  use-push-subscription.ts    (nouveau, 'use client')
  utils.ts                    (nouveau — urlBase64ToUint8Array, hashEndpoint)
  send-push.ts                (existe — story 2.12, modifié plus tard story 5.2)
  vapid.ts                    (existe — story 1.14)
lib/notifications/
  push-subscribe-schema.ts    (nouveau)
public/sw.js                  (modifié — handlers push + click + change)
docs/architecture/
  push-notifications.md       (nouveau)
docs/runbooks/
  push-rotation-vapid.md      (nouveau)
tests/unit/api/push-subscribe.test.ts
tests/unit/api/push-unsubscribe.test.ts
tests/unit/api/push-vapid-key.test.ts
lib/push/use-push-subscription.test.ts
tests/integration/push-flow.test.ts
tests/e2e/push-opt-in.spec.ts
```

### References

- [Source: lib/push/vapid.ts]
- [Source: lib/push/send-push.ts (stub story 2.12)]
- [Source: collections/Utilisateurs.ts — pushSubscription (json)]
- [Source: lib/rate-limit/kv.ts (CLAUDE.md — JAMAIS de Map() in-memory)]
- [Source: docs/architecture/zero-freeze-navigation.md — la navbar ne doit PAS re-render]
- [Source: _bmad-output/implementation-artifacts/1-12-pwa-shell-manifest-sw-icons.md — sw.js base]
- [W3C Web Push API specification]
- [Apple Web Apps Push iOS 16.4 release notes]

### Library/Framework Requirements

- Aucune dépendance ajoutée côté client (Web Push API native + PushManager).
- Côté serveur : pas de `web-push` (utilisé en story 5.2 uniquement).

### Testing Requirements

- Vitest jsdom : mock `navigator.serviceWorker`, `window.Notification`, `window.PushManager`.
- Vitest node : Payload local + mock fetch.
- Playwright Chromium : permissions + push manager (`browserContext.grantPermissions(['notifications'])`).

## Security Requirements

- **CSRF** : Origin check obligatoire (Allowlist `SITE_URL`).
- **PII** : pas d'endpoint complet ni de keys en log — uniquement hash 12 char + prefix.
- **Rate-limiting** via KV (5 req / 60 s / userId) — protège contre abus + boucles SW buggées.
- **Validation Zod stricte** : endpoint doit être HTTPS, keys longueur correcte → empêche injection malicieuse.
- **VAPID privée** : jamais lue côté client. Le endpoint `/api/push/vapid-public-key` ne sert que la **publique**.
- **Pas de stockage local** : la subscription vit en DB Payload (sécurisée par RBAC), pas en localStorage.
- **Headers HTTP** : tous les endpoints renvoient `Cache-Control: no-store, private` sauf `/api/push/vapid-public-key` (publique, cacheable).
- **CSP** : `script-src` ne doit pas changer (le SW est déjà inclus). Vérifier que la Notification API ne nécessite pas d'élargissement.

## Performance Budget

- `POST /api/push/subscribe` p95 ≤ **120 ms** (Payload update simple, no fetch externe).
- `POST /api/push/unsubscribe` p95 ≤ **80 ms**.
- `GET /api/push/vapid-public-key` p95 ≤ **20 ms** (cacheable).
- Hook `usePushSubscription` : impact 0 sur la navbar (testé via Playwright fps monitor cf. story 1.11).
- SW handler `push` : ≤ **10 ms** entre réception et `showNotification` (test manuel devtools).
- Bundle `<PushOptInButton />` ≤ **3 kB** gzipped (tree-shake-friendly).

## Observability Requirements

- Log Pino `info` `push.subscribe` : `{ userId, action: 'created'|'updated'|'unchanged', endpointHash }`.
- Log Pino `info` `push.unsubscribe` : `{ userId }`.
- Log Pino `warn` `push.subscribe.invalid` : `{ userId, issues }` (Zod fail).
- Log Pino `error` `push.subscribe.error` : `{ userId, err }`.
- Plausible event côté client (anonyme, no PII) : `Push Opt-In` (action: subscribe/unsubscribe/denied).
- Sentry breadcrumb `push:subscribe` (level info) — utile pour reconstituer un parcours utilisateur.
- Pas de log si VAPID public key request → c'est trop fréquent et bénin.

## Quality Gates (Definition of Done)

**Code & Build**
- [ ] `pnpm lint` 0 erreur, 0 warning
- [ ] `pnpm typecheck` 0 erreur (TS strict)
- [ ] `pnpm build:cf` pass (vérifier que `web-push` ne fuite pas dans le bundle client)
- [ ] `gitleaks` 0 secret
- [ ] Aucun `console.log`, aucun `any`

**Tests & Coverage**
- [ ] `pnpm test` 100 % verts
- [ ] Coverage ≥ **90 %** sur `app/api/push/**` et `lib/push/**` (hors stub `send-push.ts` qui est testé en 5.2)
- [ ] Test idempotence : 2 subscribe identiques → 1 seul `payload.update`
- [ ] Test rate-limit : 6e requête → 429 + Retry-After
- [ ] Test : aucun endpoint complet, aucune key en log (regex assertion)
- [ ] Playwright opt-in passe en Chromium (skip explicite WebKit avec note)

**Sécurité**
- [ ] Origin check actif sur subscribe/unsubscribe
- [ ] Hash endpoint utilisé partout dans les logs
- [ ] Aucune VAPID privée exposée (grep `VAPID_PRIVATE_KEY` dans `app/**` côté client → 0 résultat)
- [ ] Aucune dépendance `web-push` importée hors `lib/push/send-push.ts` (cf. story 5.2)

**Architecture**
- [ ] ADR `docs/architecture-decisions.md` : pourquoi un seul device par user en v1
- [ ] `docs/architecture/push-notifications.md` créé avec diagramme Mermaid
- [ ] Runbook rotation VAPID créé

**Documentation**
- [ ] PR : capture d'écran du bouton dans les 5 états (idle/subscribing/subscribed/denied/unsupported)
- [ ] Story : `Completion Notes`, `File List`, `Change Log` remplis

## Dev Agent Record

### Agent Model Used
_À remplir par l'agent (Kimi 2.6)_

### Debug Log References
_À remplir par l'agent_

### Completion Notes List
- [ ] Fichiers commités : oui / non _(Accord 6)_

### File List
**Nouveaux fichiers :**
_À remplir_
**Fichiers modifiés :**
_À remplir_

### Review Findings
_À remplir lors de la revue par Kimi 2.6_

## Change Log
- 2026-05-10 : Story créée pour Epic 5.
