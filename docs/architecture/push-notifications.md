# Architecture — Notifications Push Web

## Vue d'ensemble

Le système de notifications push Web permet d'envoyer des notifications à un paroissien même lorsque son navigateur ou sa PWA est en arrière-plan.

## Flux Subscribe → Send → Cleanup

```mermaid
sequenceDiagram
    participant Browser
    participant SW as Service Worker
    participant API as /api/push/subscribe
    participant Payload as Payload CMS
    participant Send as /api/push/send (story 5.2)
    participant FCM as FCM / Mozilla / WNS

    Browser->>SW: enregistrement SW (Serwist)
    Browser->>Browser: Notification.requestPermission()
    Browser->>SW: pushManager.subscribe({ userVisibleOnly, applicationServerKey })
    SW-->>Browser: PushSubscription
    Browser->>API: POST /api/push/subscribe { subscription }
    API->>API: Zod validation + auth + rate-limit
    API->>Payload: update utilisateurs.pushSubscription
    Payload-->>API: OK
    API-->>Browser: 201 created / 200 unchanged

    Note over Payload,Send: Plus tard (story 5.2) :<br/>Payload détecte un nouvel événement<br/>→ appelle /api/push/send
    Send->>Payload: find utilisateurs avec pushSubscription
    Payload-->>Send: liste subscriptions
    Send->>FCM: web-push (VAPID signé)
    FCM->>SW: push event
    SW->>Browser: showNotification(title, body, icon, data...)
    Browser->>Browser: user click → notificationclick → openWindow(url)
```

## Stockage

Le champ `pushSubscription` est un champ `json` sur la collection `utilisateurs`. Pour la v1, **un seul device par utilisateur** (la dernière subscription écrase la précédente).

Une migration vers une collection `PushSubscriptions` (1 user → N devices) est possible si l'usage le justifie post-launch — voir ADR ci-dessous.

## Points d'entrée API

| Endpoint                     | Méthode | Auth | Description                                |
| ---------------------------- | ------- | ---- | ------------------------------------------ |
| `/api/push/subscribe`        | POST    | Oui  | Enregistre / met à jour la subscription    |
| `/api/push/unsubscribe`      | POST    | Oui  | Supprime la subscription (idempotent)      |
| `/api/push/vapid-public-key` | GET     | Non  | Retourne la clé VAPID publique (cacheable) |

## Service Worker

Le fichier `app/sw.ts` (compilé par Serwist) gère trois événements push :

- **`push`** : reçoit le payload → `showNotification()` avec tag/renotify
- **`notificationclick`** : focus/reuse d'un onglet existant via `clients.matchAll()`
- **`pushsubscriptionchange`** : renouvelle la subscription et re-POST sur `/api/push/subscribe`

## Sécurité

- **CSRF** : double vérification `Origin === SITE_URL`
- **PII** : jamais d'endpoint complet dans les logs — hash SHA-256 tronqué 12 char
- **Rate-limit** : 5 req / 60 s / userId via Cloudflare KV
- **Validation Zod** : endpoint HTTPS obligatoire, keys base64url de longueur fixe

## Fichiers clés

- `app/api/push/subscribe/route.ts`
- `app/api/push/unsubscribe/route.ts`
- `app/api/push/vapid-public-key/route.ts`
- `lib/push/use-push-subscription.ts`
- `components/push/push-opt-in-button.tsx`
- `lib/notifications/push-subscribe-schema.ts`
- `lib/push/utils.ts`
- `app/sw.ts`
