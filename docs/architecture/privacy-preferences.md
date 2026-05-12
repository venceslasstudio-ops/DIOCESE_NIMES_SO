# Privacy Preferences — Architecture

## Overview

La couche confidentialité (story 6.6) ajoute un niveau de contrôle granulaire sur la visibilité des profils, la messagerie, l'affichage dans la vie de paroisse, et la gestion des blocages entre utilisateurs.

## Matrice `canSeeProfile`

| `profileVisibility` | Visiteur anonyme | Utilisateur non vérifié | Utilisateur vérifié (même paroisse) | Utilisateur vérifié (autre paroisse) | Modérateur / Super-admin |
| ------------------- | ---------------- | ----------------------- | ----------------------------------- | ------------------------------------ | ------------------------ |
| `public`            | ✅               | ✅                      | ✅                                  | ✅                                   | ✅                       |
| `paroisse`          | ❌               | ❌                      | ✅                                  | ❌                                   | ✅                       |
| `verifies`          | ❌               | ❌                      | ✅                                  | ✅                                   | ✅                       |
| `private`           | ❌               | ❌                      | ❌                                  | ❌                                   | ✅                       |

**Toujours true** : `viewer.id === target.id` (soi-même).

## Schéma `privacyPrefs`

```ts
interface PrivacyPrefs {
  version: 1
  profileVisibility: 'private' | 'paroisse' | 'verifies' | 'public'
  messageFromWhom: 'nobody' | 'paroisse' | 'verifies'
  vieParoisseDisplay: 'invisible' | 'initial' | 'full'
  searchableInDirectory: boolean
  showInBenevolatBoard: boolean
  allowComments: boolean
  cookies: { analytics: boolean; preferences: boolean }
}
```

Defaults à la création :

- `profileVisibility: 'paroisse'`
- `messageFromWhom: 'paroisse'`
- `vieParoisseDisplay: 'initial'`
- `searchableInDirectory: false` (opt-in)
- `showInBenevolatBoard: true`
- `allowComments: true`
- `cookies: { analytics: true, preferences: true }`

## Collection `BlockedUsers`

- `user` → `utilisateurs` (celui qui bloque)
- `blocked` → `utilisateurs` (celui qui est bloqué)
- `reason` : `spam | harcelement | contenu_inapproprie | autre`
- `note` : textarea 200 caractères max
- Index unique composite `(user, blocked)`

## Symétrie du blocage

Si A bloque B :

- **B ne peut plus envoyer de message à A** (`isBlocked` retourne true dans `can-send-message.ts`)
- **A ne voit plus les commentaires de B** (filtrage côté API/feed)
- **B ne voit plus les commentaires de A** (filtrage côté API/feed)
- **Pas de notification** au bloqué (silencieux par design)

Implémentation : la table stocke une seule direction (`user=A, blocked=B`), et `isBlocked(viewerId, otherId)` fait une requête OR qui couvre les deux sens.

## Points d'application

### 1. Profils

- `lib/privacy/can-see-profile.ts` utilisé dans les Server Components qui rendent `/equipe/[slug]`, `/profils/[id]`, auteurs dans le feed, commentaires.
- Si non-visible : affichage "Profil privé" / fallback selon contexte.

### 2. Messagerie

- `lib/messagerie/can-send-message.ts` (story 4.10) mis à jour :
  - `to.privacyPrefs.messageFromWhom === 'nobody'` → 403
  - `to.privacyPrefs.messageFromWhom === 'paroisse'` + from pas même paroisse → 403
  - `to.privacyPrefs.messageFromWhom === 'verifies'` + from non vérifié → 403
  - `isBlocked(to, from)` → 403 silencieux
  - Modérateurs/super-admins : toujours autorisés

### 3. Vie Paroisse

- `lib/vie-paroisse/get-display-name.ts` retourne :
  - `full` → "Marc Dupont"
  - `initial` → "M. D."
  - `invisible` → `""` (sauf isSelf / isModerator)

### 4. Commentaires

- Si `target.privacyPrefs.allowComments === false` :
  - UI : formulaire masqué
  - API : POST rejeté (403)

### 5. Notifications

- `isBlocked` consulté avant création de notification : si l'auteur de l'action est bloqué par le destinataire, la notification n'est pas créée.

## Cache

`isBlocked` utilise un cache LRU en mémoire (1000 entrées, pas de TTL implicite mais invalidation manuelle sur POST/DELETE). `canSeeProfile` est memoizé par requête SSR via `Map<number, boolean>` (pas de cache global car les prefs changent en cours de session).

## SEO / Robots

- `profileVisibility: 'public'` → `<meta name="robots" content="index,follow">`
- Autre visibilité → `<meta name="robots" content="noindex,nofollow">`

## Observabilité

Pino :

- `privacy.update { userId, changedKeys }`
- `user.blocked { actorId, targetId, reason }`
- `user.unblocked { actorId, targetId }`
- `messagerie.denied { fromUserId, toUserId, reason }`

Plausible :

- `Privacy Updated { section }`
- `User Blocked` (anonyme)
