# Préférences granulaires de notification

## Vue d'ensemble

Story 5.4 — Les utilisateurs peuvent paramétrer finement quelles notifications ils reçoivent, par type d'événement, par paroisse et par canal (push / email / in-app).

## Matrice channels × types

| Type            | Push      | Email     | In-app      |
| --------------- | --------- | --------- | ----------- |
| Annonces        | ✅ défaut | ❌ opt-in | ✅ toujours |
| Homélies        | ✅ défaut | ❌ opt-in | ✅ toujours |
| Événements      | ✅ défaut | ❌ opt-in | ✅ toujours |
| Missions        | ✅ défaut | ❌ opt-in | ✅ toujours |
| Intentions      | ✅ défaut | ❌ opt-in | ✅ toujours |
| Commentaires    | ❌ défaut | ❌ opt-in | ✅ toujours |
| Messages        | ✅ défaut | ❌ opt-in | ✅ toujours |
| Vie de paroisse | ✅ défaut | ❌ opt-in | ✅ toujours |

> **Règle d'or** : `inApp` est toujours `true` par défaut — c'est le filet de sécurité gratuit. Seul le push et l'email sont désactivables.

## Structure `NotifPrefs` (v2)

```ts
interface NotifPrefs {
  version: 2
  byType: {
    [type: NotificationType]: { push: boolean; email: boolean; inApp: boolean }
  }
  byParoisse: { [paroisseSlug: string]: { enabled: boolean } }
  digestEmail: { enabled: boolean; weekday: 'wednesday' }
  quietHours: { enabled: boolean; start: string; end: string; tz: string }
}
```

## Flow décisionnel `shouldNotify`

```
user.archived === true → false
byType[type][channel] === false → false
paroisseSlug && byParoisse[paroisseSlug]?.enabled === false → false
channel === 'push' && quietHours.enabled && isInQuietHours → false
→ true
```

## API

- `GET /api/preferences/notifications` — retourne `NotifPrefs` du user courant (migrée auto v1→v2)
- `PATCH /api/preferences/notifications` — merge profond partiel, rate-limit 30 req / 60 s

## Migration v1 → v2

**Zéro downtime, zéro migration DB.**

- Hook `afterRead` sur collection `utilisateurs` détecte `notifPrefs.version !== 2` et reshape à la volée.
- Hook `beforeChange` valide la structure cible (Zod) et persiste la version v2.
- Les anciennes valeurs v1 (`annonces`, `homelies`, `evenements`, `communaute`, `benevolat`) sont mappées vers `byType.*.push`.

## Points d'appel

- `resolveRecipients` (story 5.2) : filtre push + paroisse + quiet hours avant l'envoi
- `push-missions` : filtre v2 directement (pas via `resolveRecipients` — plafond 200/paroisse)
- `createNotification` (story 5.3) : `shouldNotify` doit être appelé avant pour éviter de créer des notifs in-app silencieuses

## Paroisses

Les slugs sont validés dynamiquement contre la collection `paroisses` (pas de hard-code côté client).
