# Dispatcher de Notifications — Architecture (Story 5.8)

## Vue d'ensemble

Le dispatcher est le point d'entrée unique pour toutes les notifications générées par les collections Payload. Il remplace les stubs disparates des stories 2.12, 3.10, 4.8 par un orchestrateur unifié, observable et testable.

```
afterChange (Payload hook)
        │
        ▼
  dispatch(payload, DispatchEvent)           ← fire-and-forget, void + catch
        │
        ├─ Producteur.detect(event)          ← pure function, retourne NotificationIntent | null
        │
        ├─ resolveRecipients(targets)        ← récupère tous les users (push + in-app + digest)
        │
        ├─ shouldNotify(user, {type, channel}) × N users
        │
        ├─ upsertOrIncrementNotification()   ← in-app (groupage v1)
        │
        ├─ enqueueNotification()             ← push (1 appel, pas N)
        │
        ├─ addToDigestQueue()                ← digest (no-op v1, consommateur direct story 5.5)
        │
        └─ payload.update(notifDispatchedAt) ← idempotence
```

## Producteurs

Un fichier par collection. Chaque producteur exporte une seule fonction pure :

```ts
export function detect(event: DispatchEvent): NotificationIntent | null
```

### Table de mapping

| Collection       | Déclencheur           | Push | In-App | Digest | groupKey                    |
|------------------|-----------------------|------|--------|--------|-----------------------------|
| annonces         | draft → published     | ✓    | ✓      | ✓      | `annonce-{paroisseSlug}`    |
| homelies         | create                | ✓    | ✓      | ✓      | `homelie-{paroisseSlug}`    |
| evenements       | draft → published     | ✓    | ✓      | si ≤14j| `evenement-{paroisseSlug}`  |
| missions         | → ouverte             | ✓    | ✓      | ✗      | `mission-{paroisseSlug}`    |
| intentions-priere| → approved            | ✗    | ✗*     | ✗      | —                           |
| vie-paroisse     | draft → published     | ✓    | ✓      | ✗      | `vieparoisse-{paroisseSlug}`|
| commentaires     | create                | ✗    | ✓      | ✗      | `commentaire-{type}-{id}`   |
| messages-prive   | create                | ✓    | ✓      | ✗      | `message-thread-{threadId}` |

*IntentionsPriere : retourne `null` car pas de champ `paroisse` sur la collection. À connecter quand un champ paroisse sera ajouté.

## Groupage v1 (upsertOrIncrement)

**Problème** : Cloudflare Workers est stateless → un buffer en mémoire ne peut pas être partagé entre instances.

**Solution retenue** : mise à jour de la notification existante en DB.

```
1ère notif groupKey=X dans 60 min → créée normalement
2ème notif même groupKey (< 60 min, read=false) → meta.groupCount++
Après 60 min ou après lecture → nouvelle notif
```

**ADR** : Un buffer Cloudflare KV ou Durable Object serait plus robuste mais ajoute de la complexité sans bénéfice au volume MVP (~5-50 notifs/jour). Documenté pour post-launch.

## Digest — consommateur direct

La story 5.5 (digest hebdo) lit directement les collections Payload sur la fenêtre 7 jours plutôt que consommer une queue. `addToDigestQueue` est donc un no-op délibéré.

**ADR** : Cette approche élimine un composant de persistence supplémentaire. Le seul inconvénient est l'impossibilité de notifier les items créés et supprimés dans la fenêtre 7j — acceptable pour ce cas d'usage.

## Idempotence

Le dispatcher pose `notifDispatchedAt` (ISO date) sur chaque document source après dispatch réussi via :

```ts
payload.update({ collection, id, data: { notifDispatchedAt: new Date().toISOString() }, context: { skipNotificationHook: true } })
```

Le `skipNotificationHook: true` dans le contexte empêche la boucle infinie (hook → update → hook).

Chaque producteur vérifie `doc.notifDispatchedAt` en premier garde (retourne `null` si posé).

## Cron event-reminders

- **Endpoint** : `POST /api/cron/event-reminders`
- **Déclencheur** : 09:00 daily (`0 9 * * *`)
- **Logique** : événements à `dateDebut ∈ [now+6.5j, now+7.5j]` → push J-7, idem pour J-1
- **Idempotence** : champ `remindersSent: { J7?: ISO, J1?: ISO }` sur la collection Evenements

## Observabilité

Tous les dispatches loggent avec Pino structuré :

| op                              | payload                                         |
|---------------------------------|-------------------------------------------------|
| `notification.dispatch.start`   | collection, operation, docId, triggeredBy       |
| `notification.dispatch.intent`  | type, paroisseSlug, channels                    |
| `notification.dispatch.recipients` | count, pushCount, inAppCount, emailCount     |
| `notification.dispatch.done`    | durationMs                                      |
| `notification.dispatch.error`   | err                                             |
| `notification.grouped`          | userId, groupKey, notificationId, groupCount    |

## Fichiers concernés

```
lib/notifications/
  dispatcher.ts                  ← orchestrateur principal
  dispatcher-types.ts            ← DispatchEvent, NotificationIntent, WithNotifDispatch
  producers/
    index.ts                     ← ALL_PRODUCERS + re-exports
    annonces.ts / homelies.ts / evenements.ts / missions.ts
    intentions.ts / vie-paroisse.ts / commentaires.ts / messages.ts
  create-notification.ts         ← +upsertOrIncrementNotification
  digest-queue.ts                ← signature élargie, no-op ADR

hooks/
  notifyModerationWorkflow.ts    ← → dispatch (annonces)
  notifyVieParoissePublished.ts  ← → dispatch (vie-paroisse)
  notifyMissionPublished.ts      ← → dispatch (missions)
  notifyHomeliePublished.ts      ← → dispatch (homelies)
  notifyIntentionWorkflow.ts     ← → dispatch (intentions-priere)

collections/Annonces.ts + Homelies.ts + Evenements.ts + Missions.ts
collections/IntentionsPriere.ts + VieParoisse.ts
  ← +notifDispatchedAt field

collections/Evenements.ts
  ← +remindersSent field

migrations/
  20260511_170000_notif_dispatched_at_columns.ts
  20260511_170100_evenements_reminders_sent.ts

app/api/cron/event-reminders/route.ts
crons/index.ts  ← +job 09:00 daily
```
