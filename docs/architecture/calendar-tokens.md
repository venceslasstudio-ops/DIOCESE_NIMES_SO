# Architecture — Tokens calendriers personnalisés

## Vue d'ensemble

Les utilisateurs connectés peuvent créer des **tokens privés révocables** qui leur permettent de synchroniser un flux iCal personnalisé dans leur agenda externe (iCloud, Google Calendar, Outlook, Thunderbird).

Chaque token définit quelles sources inclure :

- Paroisses (1 à 5)
- Types d'événements (messes, événements ponctuels, vie paroissiale)
- Calendrier liturgique de l'Église
- Événements auxquels l'utilisateur est inscrit

## Modèle de menace

### Token leak

- **Probabilité** : faible (URL copiée partagée par erreur)
- **Impact** : un attaquant peut lire les événements du user
- **Mitigation** :
  - Entropie 192 bits (24 random bytes → base64url 32 chars)
  - Rotation possible à tout moment (bouton « Renouveler »)
  - Révocation immédiate (`revoked: true` → 404)
  - Pas de cache public (`Cache-Control: private`)

### Timing oracle

- **Risque** : différencier token inexistant vs révoqué par la latence
- **Mitigation** : délai constant 50 ms minimum sur 404

### Cache poisoning

- **Risque** : proxy/CDN cache le contenu d'un token compromis
- **Mitigation** :
  - `Cache-Control: private` (jamais `public`)
  - Pas de `s-maxage` positif
  - ETag pour revalidation conditionnelle

## Composition iCal

### UID stable

Format : `<source>-<evenementId>-<rrule-hash>@nimes-sud.catholique.fr`

Les agendas externes (Google, Apple, Outlook) utilisent l'UID pour merger les mises à jour. Un UID stable garantit que modifier un événement ne crée pas de doublon.

### VTIMEZONE Europe/Paris

Le bloc VTIMEZONE complet est inclus systématiquement. Sans lui, Outlook 2016 fait des décalages d'1h été/hiver.

### Déduplication

Si un événement apparaît dans plusieurs sources (ex: événement paroissial + inscription), un seul VEVENT est conservé (hash par UID).

### Fenêtre temporelle

`[now - 90j, now + 365j]` — pas tout l'historique, pour des raisons de performance.

## Ajouter une nouvelle source

1. Modifier `lib/calendar/sources-schema.ts` → ajouter le champ dans `CalendarSourcesSchema`
2. Modifier `lib/calendar/compose-perso-ics.ts` → fetch la collection + conversion VEVENT
3. Modifier `app/(frontend)/parametres/calendriers/perso-section.tsx` → ajouter le toggle UI
4. Mettre à jour les tests unitaires

## Endpoints

| Méthode | Endpoint                           | Auth               | Description                              |
| ------- | ---------------------------------- | ------------------ | ---------------------------------------- |
| GET     | `/api/calendar/perso/[token].ics`  | Non (token = auth) | Flux iCal personnalisé                   |
| POST    | `/api/calendar-tokens`             | Oui                | Créer un token                           |
| GET     | `/api/calendar-tokens`             | Oui                | Lister mes tokens                        |
| PATCH   | `/api/calendar-tokens/[id]`        | Oui                | Modifier sources/label                   |
| POST    | `/api/calendar-tokens/[id]/rotate` | Oui                | Rotation (nouveau token, ancien révoqué) |
| DELETE  | `/api/calendar-tokens/[id]`        | Oui                | Révocation soft + delete après 30j       |

## Rate-limits

- Fetch `.ics` : 60 req/h/token (KV rate-limit)
- POST / PATCH : 10 req/h/user
- Rotate : 5 req/h/user
- DELETE : 10 req/h/user

## Cron cleanup

`30 4 * * *` → `/api/cron/calendar-tokens-cleanup`

- **Hard delete** : tokens révoqués depuis > 30 jours
- **Rotation forcée** : tokens non utilisés depuis > 365 jours → révocation + log

## Observabilité

Logs Pino structurés :

- `calendar.token.created`
- `calendar.token.fetched`
- `calendar.token.rotated`
- `calendar.token.revoked`
- `calendar.token.not_found`
