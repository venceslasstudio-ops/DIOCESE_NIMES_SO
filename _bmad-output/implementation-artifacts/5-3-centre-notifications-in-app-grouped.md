# Story 5.3 : Centre de notifications in-app (groupé par type, badge compteur)

Status: backlog

## Story

En tant qu'**utilisateur connecté**,
je veux **un centre de notifications accessible depuis la navbar (icône cloche + badge compteur), qui me liste mes notifications regroupées par type avec lien vers la ressource concernée, état lu/non-lu et action « tout marquer comme lu »**,
afin de **rattraper d'un coup d'œil ce qui s'est passé pendant que j'étais hors de l'app, même sans avoir activé les push**.

## Acceptance Criteria

1. **AC-1 — Collection Payload `Notifications`** :
   - Champs :
     - `id` (auto)
     - `user` : relationship `utilisateurs` (required, indexed)
     - `type` : select `'annonce' | 'homelie' | 'evenement' | 'mission' | 'intention' | 'commentaire' | 'message' | 'moderation' | 'systeme'` (required, indexed)
     - `title` : text required (≤ 80 char)
     - `body` : text optional (≤ 200 char)
     - `url` : text required (chemin relatif)
     - `imageUrl` : text optional
     - `read` : checkbox default `false` (indexed)
     - `readAt` : date optional
     - `createdAt` : date auto
     - `groupKey` : text (calculé : `<type>-<paroisseSlug?>-<refId?>`) → utilisé pour groupage UI
     - `meta` : json optional (refId, paroisseSlug, auteurId — dépend du type)
     - `deliveredVia` : json `{ push: boolean, email: boolean }` (info debug)
   - Index composite : `(user, read, createdAt DESC)` (migration `idx_notifications_user_read_createdAt`).
   - Access control :
     - `read`/`update` : seul le user propriétaire (et super-admin/moderateur).
     - `create` : système uniquement (`req.context?.systemCreate === true`).
     - `delete` : super-admin uniquement.
   - **Rétention** : nettoyage auto (cron daily) des notifications `read = true` âgées > 30 jours et `read = false` âgées > 90 jours. Cron job ajouté dans `crons/index.ts` (`0 4 * * *` → `/api/cron/notifications-cleanup`).

2. **AC-2 — API endpoints** :
   - `GET /api/notifications?cursor=&limit=20&filter=all|unread` :
     - Auth required.
     - Pagination cursor (createdAt DESC + id pour stabilité).
     - Retourne `{ items: Notification[], nextCursor: string | null, unreadCount: number, totalCount: number }`.
     - Cache `Cache-Control: private, no-store`.
   - `POST /api/notifications/[id]/read` : marque une notif lue (auth + ownership).
   - `POST /api/notifications/read-all` : marque toutes les notifs du user comme lues (atomique, batched).
   - `GET /api/notifications/unread-count` :
     - Endpoint léger pour le badge navbar.
     - Cache `private, max-age=10` + `stale-while-revalidate=30`.
     - Réponse `{ unreadCount: number }` (max retourné : 99 — au-delà retourne `{ unreadCount: 99, plus: true }`).

3. **AC-3 — Page `/notifications`** :
   - Server Component qui SSR la première page (20 items) + `unreadCount`.
   - Rendu mobile-first (cf. design.md, Aura - Curation Flow).
   - Groupage par **section temporelle** : `Aujourd'hui`, `Cette semaine`, `Plus ancien` (calcul côté serveur, basé sur `createdAt` + timezone Europe/Paris).
   - Au sein d'une section, **groupage par `groupKey`** quand ≥ 2 items partagent le même groupKey :
     - Affichage compact : « 3 nouvelles annonces — Bethléem » + chevron expansible (Client Component pour expand).
     - Si 1 seul item dans le groupKey → affichage standard direct.
   - Chaque item :
     - Icône type (cohérente avec design tokens).
     - Title + body en 1-2 lignes (truncate).
     - Timestamp relatif (`il y a 3 h`, `hier`, `mar. 2 mai`) via `lib/utils/format-relative-time.ts` (à créer si pas déjà — vérifier story 4.2/4.4).
     - Lien `<Link>` vers `notification.url` qui marque comme lu via `POST /api/notifications/[id]/read` (côté Client transition).
     - État `unread` : pastille violet `--accent-primary`, fond très légèrement teinté.
     - État `read` : opacité réduite (0.7), pas de pastille.
   - Action « Tout marquer comme lu » en haut (Client Component) → POST `/api/notifications/read-all` + optimistic update.
   - Filtre tabs : `Toutes` / `Non lues` (URL `?filter=unread`).
   - Empty state : illustration + texte « Aucune notification pour le moment 🕊️ ».
   - Skeleton screens pendant chargement (jamais de spinner brut — cf. CLAUDE.md).
   - Pagination « infinite scroll » via Intersection Observer (Client Component) — fallback bouton « Charger plus » sans JS.

4. **AC-4 — Badge compteur dans la navbar** :
   - Slot existant dans la navbar Liquid Glass (story 1.10 prévoit le slot).
   - Badge rouge avec compteur (≤ 99, sinon `99+`) sur l'icône `Notifications`.
   - **CRITIQUE** : la navbar ne doit JAMAIS re-render (CLAUDE.md). Le badge est un **composant client isolé** `<NotificationBadge />` qui :
     - Lit le compteur via `useSWR('/api/notifications/unread-count', fetcher, { refreshInterval: 60_000, revalidateOnFocus: true })`.
     - Reçoit aussi des updates Realtime via Supabase (`notifications` table → channel filtered par `user_id`) — bump le compteur en temps réel.
     - Stocké dans un context React isolé `NotificationCountProvider` mounté **dans le layout racine au-dessus de la navbar mais qui n'invalide pas les enfants** (pattern : provider qui ne re-render que ses descendants, ou animation DOM hors React via `ref.current.dataset.count = '...'`).
   - Test Playwright : ouvrir 2 onglets, créer une notif via API admin, vérifier que le badge passe à `1` dans les 5 s sur les 2 onglets.

5. **AC-5 — Hooks Payload de création de notifications** :
   - **Cette story crée la machinerie**, mais ne fait **pas** d'écriture en masse depuis les autres hooks (c'est le rôle de la story 5.8).
   - Helper `lib/notifications/create-notification.ts` :
     ```ts
     createNotification(payload: BasePayload, input: {
       userId: number
       type: NotificationType
       title: string
       body?: string
       url: string
       imageUrl?: string
       groupKey?: string
       meta?: Record<string, unknown>
       deliveredVia?: { push?: boolean; email?: boolean }
     }): Promise<Notification>
     ```
   - Truncation auto des champs (title ≤ 80, body ≤ 200, url validé `startsWith('/')`).
   - `groupKey` calculé automatiquement si non fourni : `<type>-<meta.paroisseSlug ?? 'all'>-<meta.refId ?? id>`.
   - Crée avec `req.context: { systemCreate: true }` pour passer l'access control.

6. **AC-6 — Realtime Supabase channel** :
   - Le client (page + badge) écoute `supabase.channel('notifications:user-' + userId).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user=eq.${userId}` }, ...)`.
   - Sur insert → bump compteur, prepend item (si page ouverte).
   - Sur update (`read = true`) → décrémente.
   - **Note tech** : Payload écrit en DB Postgres → Supabase Realtime publie sur la channel. La table `notifications` doit être dans la `publication` Supabase Realtime (vérifier dans dashboard ou via migration).
   - Reconnexion auto avec backoff (Supabase JS gère).
   - Limit 1 channel par user (idempotent, cleanup au unmount).

7. **AC-7 — Tests** :
   - **Unit** `lib/notifications/create-notification.test.ts` :
     - Truncation title/body.
     - groupKey calculé.
     - Validation url.
   - **Unit** `app/api/notifications/route.test.ts` :
     - Pagination cursor stable.
     - Filter unread.
     - Auth required.
     - Ne retourne que les notifs du user courant.
   - **Integration** `tests/integration/notifications-flow.test.ts` :
     - createNotification → fetch list → unread → markRead → unread count diminue.
   - **Playwright** `tests/e2e/notifications-center.spec.ts` :
     - Page `/notifications` accessible authentifié.
     - Badge mis à jour en realtime (2 onglets, vérifier propagation < 5 s).
     - Marquer tout lu → badge disparaît.
     - Empty state s'affiche correctement.
     - Click sur notif → marque lue + redirection.

8. **AC-8 — A11y AAA** :
   - `<NotificationBadge>` : `aria-label="3 notifications non lues"` (mis à jour dynamiquement), `role="status"`, `aria-live="polite"`.
   - Page `/notifications` :
     - `<main role="main">`, `<h1>Notifications</h1>`.
     - Liste sémantique `<ul role="list">`.
     - Chaque item `<li>` avec `<a>` focusable, focus ring visible.
     - Bouton « Tout marquer comme lu » : `<button>` avec confirmation visuelle (announcement aria-live).
     - Tabs filtre : pattern WAI-ARIA Tabs (role tablist/tab/tabpanel) ou plus simple : Link entre `?filter=all` et `?filter=unread` avec `aria-current`.
     - Contraste minimum 7:1 (testé via axe DevTools en CI Playwright).

9. **AC-9 — Performance** :
   - Page `/notifications` LCP ≤ 1.8 s sur Android entrée de gamme (cf. design.md target).
   - JS bundle de la page : ≤ **18 kB gzipped** (mesuré via `next/bundle-analyzer`).
   - Realtime ne fait pas re-render la page entière — diff prepend uniquement.
   - Cron cleanup nettoie ≤ 5000 notifs par run, 1 query batched (no N+1).

10. **AC-10 — Documentation** :
    - `docs/architecture/notifications-center.md` : flow, schéma collection, diagramme realtime.
    - ADR : pourquoi groupage `groupKey` côté DB et pas full client-side.
    - ADR : pourquoi `NotificationCountProvider` isolé (pour éviter re-render navbar).

## Tasks / Subtasks

- [ ] **Task 1 — Collection Notifications + migration** (AC #1)
  - [ ] 1.1 `collections/Notifications.ts` (champs + access control + index).
  - [ ] 1.2 `pnpm payload:migrate:create --name notifications_collection` + `pnpm payload:generate:types`.
  - [ ] 1.3 Migration index composite.
  - [ ] 1.4 Activer table dans publication Supabase Realtime.

- [ ] **Task 2 — Helper `createNotification`** (AC #5)
  - [ ] 2.1 `lib/notifications/create-notification.ts` avec truncation + groupKey auto.
  - [ ] 2.2 Tests unit.

- [ ] **Task 3 — API endpoints** (AC #2)
  - [ ] 3.1 `GET /api/notifications` avec cursor pagination.
  - [ ] 3.2 `POST /api/notifications/[id]/read`.
  - [ ] 3.3 `POST /api/notifications/read-all`.
  - [ ] 3.4 `GET /api/notifications/unread-count` (cache SWR).

- [ ] **Task 4 — Page `/notifications`** (AC #3, #6, #8)
  - [ ] 4.1 Server Component `app/(frontend)/notifications/page.tsx` (SSR initial).
  - [ ] 4.2 Client Component `<NotificationsList>` (infinite scroll + supabase realtime).
  - [ ] 4.3 Groupage temporel + groupKey expansible.
  - [ ] 4.4 Tabs filter all/unread via URL.
  - [ ] 4.5 Empty state + skeleton.
  - [ ] 4.6 Conformité a11y.

- [ ] **Task 5 — Badge navbar isolé** (AC #4)
  - [ ] 5.1 `components/notifications/notification-badge.tsx` (Client Component).
  - [ ] 5.2 SWR + Supabase realtime channel.
  - [ ] 5.3 Mounted dans navbar slot existant story 1.10 (vérifier).
  - [ ] 5.4 Test Playwright propagation realtime.

- [ ] **Task 6 — Cron cleanup** (AC #1)
  - [ ] 6.1 `app/api/cron/notifications-cleanup/route.ts` (auth bearer).
  - [ ] 6.2 Job dans `crons/index.ts` (`0 4 * * *`).

- [ ] **Task 7 — Tests** (AC #7)
  - [ ] 7.1 Unit create-notification (4 cas).
  - [ ] 7.2 Unit API (5 cas).
  - [ ] 7.3 Integration flow.
  - [ ] 7.4 Playwright (4 cas) + axe a11y.

- [ ] **Task 8 — Documentation** (AC #10)
  - [ ] 8.1 `docs/architecture/notifications-center.md`.
  - [ ] 8.2 ADR groupKey.
  - [ ] 8.3 ADR provider isolé.

## Dev Notes

### Pourquoi un compteur côté serveur et pas client-only ?

- Le badge doit refléter l'état partagé entre devices (mobile + desktop d'une même personne).
- Realtime Supabase fait converger les 2 onglets sans polling agressif.
- SWR refresh 60 s = filet de sécurité si une connexion realtime tombe.

### Provider isolé pour éviter re-render navbar

```tsx
// app/layout.tsx
<NotificationCountProvider>
  <Navbar /> {/* contient <NotificationBadge /> */}
  {children}
</NotificationCountProvider>
```

Le provider doit utiliser **`useSyncExternalStore`** plutôt que `useState` + Context :
```tsx
function useNotificationCount() {
  return useSyncExternalStore(
    (cb) => store.subscribe(cb),
    () => store.getCount(),
    () => 0, // SSR
  )
}
```
Seuls les composants qui appellent `useNotificationCount()` (= le badge) re-render. La navbar webgl ne re-render jamais.

Alternative (encore plus safe) : **muter `data-count` sur un nœud DOM** via ref imperative — aucun React re-render impliqué. Choisir l'option en fonction du test fps Playwright.

### groupKey : calcul

- `annonce` → `annonce-<paroisseSlug>` (regroupe les annonces d'une même paroisse).
- `homelie` → `homelie-<paroisseSlug>` (regroupe).
- `evenement` → `evenement-<paroisseSlug>-<refId>` (par événement, regroupe les rappels J-7/J-1).
- `commentaire` → `commentaire-<refType>-<refId>` (regroupe par ressource commentée).
- `message` → `message-<threadId>` (regroupe par thread).
- `mission`, `intention`, `moderation`, `systeme` → `<type>-<refId>`.

### Stratégie de rétention

- Lus > 30 jours → delete.
- Non lus > 90 jours → delete (un user qui n'ouvre pas en 90 j n'y reviendra pas — cf. UX standard).
- Soft-delete pas nécessaire (pas de besoin de récupération).
- Documenter dans la politique de confidentialité (cf. story 6.7).

### Pièges à éviter

- ❌ Ne **PAS** utiliser un Context React standard pour le compteur — ça ferait re-render la navbar.
- ❌ Ne **PAS** faire de polling 5 s sur `/api/notifications/unread-count` (drain batterie + bande passante). Utiliser realtime + SWR 60 s.
- ❌ Ne **PAS** mark-read automatiquement à l'ouverture de la page (UX violante — l'utilisateur veut voir ce qui est neuf). Mark-read uniquement au click sur le lien ou bouton « tout marquer ».
- ❌ Ne **PAS** stocker le count en localStorage (incohérent multi-device).
- ❌ Ne **PAS** créer la collection sans access control restrictif — fuite de notifs entre users serait critique.
- ⚠️ Vérifier que la table `notifications` est dans la publication Supabase Realtime (manuel via dashboard, à documenter dans `docs/runbooks/`).

### Project Structure Notes

```
collections/Notifications.ts                           (nouveau)
migrations/<timestamp>_notifications_collection.ts     (nouveau)
migrations/<timestamp>_idx_notifications_composite.ts  (nouveau)
lib/notifications/
  create-notification.ts                               (nouveau)
  notification-types.ts                                (nouveau — types stricts)
app/api/notifications/
  route.ts                                             (GET list)
  [id]/read/route.ts                                   (POST)
  read-all/route.ts                                    (POST)
  unread-count/route.ts                                (GET)
app/api/cron/notifications-cleanup/route.ts            (POST cron)
app/(frontend)/notifications/
  page.tsx                                             (Server Component)
  notifications-list.tsx                               (Client Component)
  notification-item.tsx
  empty-state.tsx
  skeleton.tsx
components/notifications/
  notification-badge.tsx                               (Client, isolé)
  notification-count-provider.tsx                      (useSyncExternalStore)
docs/architecture/notifications-center.md              (nouveau)
docs/runbooks/notifications-realtime-publication.md    (nouveau)
crons/index.ts                                         (modifié — ajout job cleanup)
tests/unit/...
tests/integration/notifications-flow.test.ts
tests/e2e/notifications-center.spec.ts
```

### References

- [Source: collections/Utilisateurs.ts]
- [Source: docs/architecture/zero-freeze-navigation.md — la navbar ne re-render JAMAIS]
- [Source: components/navbar/* (story 1.10) — slot pour badge]
- [Source: lib/supabase/* (story 1.4) — client realtime]
- [Source: design.md — Aura - Curation Flow]
- [Source: CLAUDE.md — performance critique navbar]

### Library/Framework Requirements

- `swr` (déjà présent stories 2.6, 4.10).
- Aucune nouvelle dépendance.

### Testing Requirements

- Vitest unit + integration.
- Playwright Chromium + WebKit (au moins le rendu de la page, realtime peut être skip WebKit si flaky).
- axe-playwright pour a11y AAA.

## Security Requirements

- **Access control strict** : un user ne peut lire/marquer que **ses propres** notifications. Test : créer notif user A, fetcher avec user B → 0 résultat / 403 sur read.
- **Pas de PII publique** : les `meta.refId` ne doivent jamais exposer un id privé d'un autre user (ex : pour un message privé, `refId` = threadId, pas userId d'autrui).
- **CSRF** : POST endpoints vérifient Origin.
- **Rate-limiting** : `read-all` limité 5/min/user (KV).
- **Realtime channel** : Supabase RLS doit filtrer `user_id = auth.uid()` (vérifier policy — ajouter migration RLS si manquante).
- **Cron cleanup** : auth bearer interne.
- **Lim 99+** : éviter de retourner exact count si > 99 (réduit la surface d'inférence).

## Performance Budget

- `GET /api/notifications` p95 ≤ **150 ms** (cursor pagination + index).
- `GET /api/notifications/unread-count` p95 ≤ **40 ms** (count query indexée).
- Page `/notifications` LCP mobile ≤ **1.8 s**.
- Bundle page ≤ **18 kB gzip**.
- Bundle badge ≤ **4 kB gzip**.
- Cron cleanup 5000 notifs : ≤ **20 s**.
- Realtime latency : insert → badge update ≤ **3 s** p95 (test Playwright 2 onglets).

## Observability Requirements

- Log Pino `info` `notification.created` : `{ userId, type, groupKey }`.
- Log Pino `info` `notification.read` : `{ userId, notificationId }`.
- Log Pino `info` `notification.read_all` : `{ userId, count }`.
- Log Pino `info` `notification.cleanup` : `{ scanned, deleted, durationMs }`.
- Plausible event `Notifications Open` (côté client).
- Plausible event `Notification Click` `{ type }` (anonyme).
- Sentry : capture erreur si realtime channel disconnected > 30 s.

## Quality Gates (Definition of Done)

**Code & Build**
- [ ] `pnpm lint` 0 erreur, 0 warning
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass
- [ ] `gitleaks` 0 secret

**Tests & Coverage**
- [ ] `pnpm test` 100 % vert
- [ ] Coverage ≥ **85 %** sur `lib/notifications/create-notification.ts`, API routes, page client.
- [ ] Playwright : 4 cas + axe a11y AAA pass.

**A11y**
- [ ] axe DevTools : 0 violation contraste, 0 violation aria.
- [ ] Navigation clavier complète vérifiée.

**Performance**
- [ ] Bundle page ≤ 18 kB gzip (rapport bundle-analyzer en PR).
- [ ] LCP mesuré ≤ 1.8 s en Lighthouse mobile.
- [ ] Navbar 60fps maintenu (test Playwright fps monitor de la story 1.11 inclut une création de notif → vérifier 0 frame drop).

**Realtime**
- [ ] Test 2 onglets : propagation < 5 s vérifiée.
- [ ] Reconnexion auto vérifiée (kill connexion + restore).

**Sécurité**
- [ ] Test : user A lit notifs de user B → 403/empty.
- [ ] RLS Supabase policy validée (migration committée).
- [ ] Rate-limit read-all OK.

**Architecture**
- [ ] ADR provider isolé.
- [ ] ADR groupKey calculé serveur.
- [ ] `docs/architecture/notifications-center.md` complet.
- [ ] Runbook activation table dans publication Supabase.

**Documentation**
- [ ] PR : capture page + badge + 99+ overflow.
- [ ] Story : Completion Notes / File List / Change Log.

## Dev Agent Record

### Agent Model Used
_À remplir par Kimi 2.6_

### Debug Log References
_À remplir_

### Completion Notes List
- [ ] Fichiers commités _(Accord 6)_

### File List
**Nouveaux :** _À remplir_
**Modifiés :** _À remplir_

### Review Findings
_À remplir lors de la revue Kimi 2.6_

## Change Log
- 2026-05-10 : Story créée pour Epic 5.
