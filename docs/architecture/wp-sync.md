# Architecture — Synchronisation WordPress

## Vue d'ensemble

La synchronisation WordPress pousse automatiquement les contenus publiés (`Annonces`, `Evenements`, `Homelies`) vers le site WordPress du diocèse (`nimes-catholique.fr`).

```
┌─────────────────┐     afterChange      ┌──────────────────┐
│   Collections   │ ─────────────────────> │  syncDocumentToWp │
│  (Payload CMS)  │                        │  (lib/wp-sync)   │
└─────────────────┘                        └────────┬─────────┘
         │                                         │
         │                                         │
         v                                         v
┌─────────────────┐     create/update      ┌──────────────────┐
│   WpSyncQueue   │ <───────────────────── │  WpSyncProvider   │
│   (audit log)   │                        │  (abstraction)    │
└─────────────────┘                        └────────┬─────────┘
                                                      │
                                                      │ REST API
                                                      v
                                            ┌──────────────────┐
                                            │  WordPress       │
                                            │  nimes-catholique│
                                            └──────────────────┘
```

## Provider abstraction

Deux implémentations de `WpSyncProvider` :

- **`wordpress-rest`** : appelle l'API REST WP réelle (avec Application Password, JWT ou Basic).
- **`noop`** : log-only, utilisé quand `wpSyncEnabled === false` ou `WP_BASE_URL` absent.

La factory `getWpSyncProvider(settings.wpSyncEnabled, settings.wpAuthMode)` sélectionne l'implémentation au runtime.

## Mapping des collections

Chaque collection a un mapper dédié :

| Collection | Mapper               | Champ Lexical | Catégorie WP                          |
| ---------- | -------------------- | ------------- | ------------------------------------- |
| Annonces   | `annonce-to-wp.ts`   | `contenu`     | `paroisses-nimes-sud` + slug paroisse |
| Evenements | `evenement-to-wp.ts` | `description` | `paroisses-nimes-sud`                 |
| Homelies   | `homelie-to-wp.ts`   | `transcript`  | `paroisses-nimes-sud` + slug paroisse |

Tous les mappers :

- Convertissent Lexical → HTML via `lib/lexical/to-html.ts`
- Sanitisent le HTML (whitelist : `p`, `h2`-`h4`, `ul`, `ol`, `li`, `blockquote`, `strong`, `em`, `a`, `br`, `img`)
- Ajoutent un backlink canonique en fin de contenu

## Politique de retry

- Backoff exponentiel : `2^attemptCount` minutes (1, 2, 4, 8, 16 min)
- Cap à 5 tentatives par document
- Cron horaire (`0 * * * *`) parcourt les docs `failed` avec `attemptCount < 5`
- Si max atteint → log error + AuditLog, statut figé `failed`
- Resync manuel possible (reset `attemptCount` à 0)

## Kill switch

- `Settings.wpSyncEnabled` (checkbox, `false` par défaut)
- Désactivé → tous les hooks deviennent no-op (log debug uniquement)
- Le statut existant `wpSynced.status` n'est pas modifié
- Si `WP_BASE_URL` non défini → noop provider silencieux (1 warning au boot)

## Sécurité

- Credentials en env vars uniquement (`WP_APP_USER`, `WP_APP_PASSWORD`, etc.)
- Jamais loggés, jamais stockés en DB
- Sanitization HTML stricte côté serveur (`sanitize-html`)
- Backlink canonique obligatoire
- Aucune donnée utilisateur sensible n'est envoyée à WP

## Lock applicatif

Un `Map<string, Promise>` par `(collection, docId)` empêche les sync simultanées. Le deuxième appel attend la résolution du premier.

## Anti double-sync (echo-loop)

Quand `syncDocumentToWp` met à jour le doc via `payload.update`, le hook `afterChange` se re-déclenche. Une garde temps (30s) ignore les hooks récents sur un doc déjà `synced`.
