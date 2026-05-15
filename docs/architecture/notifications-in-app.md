# Architecture — Centre de notifications in-app

## Vue d'ensemble

Le centre de notifications in-app centralise les alertes visibles dans l'application : annonces, homélies, événements, missions, intentions, commentaires, messages, modération et notifications système.

Les notifications sont persistées dans Payload/PostgreSQL, affichées sur `/notifications`, exposées via des API JSON privées, et synchronisées avec le badge navbar via un store client isolé + Supabase Realtime.

## Modèle de données

Collection Payload : `notifications`.

Champs principaux :

| Champ          | Type                        | Rôle                    |
| -------------- | --------------------------- | ----------------------- |
| `user`         | relationship `utilisateurs` | destinataire            |
| `type`         | enum                        | catégorie fonctionnelle |
| `title`        | text max 80                 | titre court             |
| `body`         | text max 200                | détail optionnel        |
| `url`          | text                        | chemin relatif interne  |
| `read`         | checkbox                    | état lu/non lu          |
| `readAt`       | date                        | date de lecture         |
| `groupKey`     | text                        | groupage UI             |
| `meta`         | json                        | contexte métier         |
| `deliveredVia` | json                        | canaux déjà utilisés    |

Index critique : `(user_id, read, created_at DESC)` pour la page et le badge.

## Flux de création

```mermaid
sequenceDiagram
    participant Domain as Hook / Server Action métier
    participant Helper as createNotification()
    participant Payload as Payload CMS
    participant DB as PostgreSQL
    participant Realtime as Supabase Realtime
    participant Badge as Badge navbar

    Domain->>Helper: userId, type, title, url, meta
    Helper->>Helper: truncate title/body + validate relative URL
    Helper->>Payload: create notifications avec context.systemCreate
    Payload->>Payload: beforeChange groupKey/readAt
    Payload->>DB: INSERT notifications
    DB-->>Realtime: INSERT public.notifications
    Realtime-->>Badge: incrément compteur non-lu
```

## APIs

| Endpoint                          | Méthode | Cache                                            | Description                                                |
| --------------------------------- | ------- | ------------------------------------------------ | ---------------------------------------------------------- |
| `/api/notifications`              | GET     | `private, no-store`                              | liste paginée par cursor, filtre `all`/`unread`            |
| `/api/notifications/unread-count` | GET     | `private, max-age=10, stale-while-revalidate=30` | compteur badge, plafonné `99+`                             |
| `/api/notifications/[id]/read`    | POST    | `private, no-store`                              | marque une notification propriétaire comme lue             |
| `/api/notifications/read-all`     | POST    | `private, no-store`                              | marque toutes les notifications utilisateur comme lues     |
| `/api/cron/notifications-cleanup` | POST    | n/a                                              | purge notifications lues > 30 jours et non lues > 90 jours |

Les mutations POST vérifient `Origin === NEXT_PUBLIC_SITE_URL`. `read-all` est rate-limité à 5 requêtes / 60 s / utilisateur.

## Page `/notifications`

La page est un Server Component qui charge les 20 dernières notifications via SQL ciblé, puis délègue l'interaction au Client Component `NotificationsList`.

Comportements UI :

- groupage temporel : aujourd'hui, cette semaine, plus ancien ;
- groupage fonctionnel par `groupKey` lorsque plusieurs notifications similaires existent ;
- filtre `Toutes` / `Non lues` synchronisé dans l'URL ;
- infinite scroll via `IntersectionObserver` ;
- marquage lu optimiste au clic ;
- empty state accessible ;
- skeleton sans spinner brut.

## Badge navbar isolé

Le badge utilise `useSyncExternalStore` avec un store module-level dans `components/notifications/notification-count-store.ts`.

Objectifs :

- éviter tout re-render de `NavbarShell` ;
- poller `/api/notifications/unread-count` toutes les 60 s ;
- appliquer les événements Supabase Realtime `INSERT`/`UPDATE` sur `public.notifications` filtrés par `user_id` ;
- afficher `99+` au-delà du seuil.

## Nettoyage

Le cron `/api/cron/notifications-cleanup` est protégé par `CRON_INTERNAL_TOKEN`.

Politique :

- notification lue : suppression après 30 jours ;
- notification non lue : suppression après 90 jours ;
- batch maximum : 5000 suppressions par exécution.

## Fichiers clés

- `collections/Notifications.ts`
- `lib/notifications/create-notification.ts`
- `lib/notifications/queries.ts`
- `app/api/notifications/route.ts`
- `app/api/notifications/unread-count/route.ts`
- `app/api/notifications/[id]/read/route.ts`
- `app/api/notifications/read-all/route.ts`
- `app/api/cron/notifications-cleanup/route.ts`
- `app/(frontend)/notifications/page.tsx`
- `app/(frontend)/notifications/notifications-list.tsx`
- `components/notifications/notification-count-store.ts`
- `components/notifications/notification-badge.tsx`
