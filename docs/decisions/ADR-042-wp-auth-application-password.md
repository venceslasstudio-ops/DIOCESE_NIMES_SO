# ADR-042 : Authentification WordPress — Application Password (recommandé)

## Statut

Accepté — Story 8.4

## Contexte

L'API REST WordPress nécessite une authentification pour créer/modifier/supprimer des posts. Trois modes sont supportés :

1. **Application Password** (WP 5.6+)
2. **JWT** (plugin tiers : JWT Authentication for WP REST API)
3. **Basic Auth** (HTTP Basic avec user/pass)

## Décision

**Application Password** est le mode par défaut et recommandé.

## Justification

| Critère        | Application Password           | JWT                             | Basic                      |
| -------------- | ------------------------------ | ------------------------------- | -------------------------- |
| Standard natif | Oui (WP 5.6+)                  | Non (plugin requis)             | Oui (HTTP)                 |
| Révocation     | Facile (profil utilisateur WP) | Dépend du plugin                | Changer le mot de passe    |
| Scope          | Limité au compte créateur      | Dépend de la config plugin      | Complet                    |
| Sécurité       | Bonne (token dédié, révocable) | Bonne si bien configuré         | Mauvaise sans HTTPS strict |
| Simplicité     | Très simple (1 token par app)  | Moyenne (gestion refresh token) | Simple mais risquée        |

## Implémentation

```
Authorization: Basic base64(username:application_password)
```

- Le header est identique à Basic Auth mais le mot de passe est un **Application Password** généré par WP, pas le mot de passe principal.
- Le compte WP dédié (`bot-paroisses-nimes-sud`) a le rôle **Éditeur**.
- Les credentials sont stockés en env vars (`WP_APP_USER`, `WP_APP_PASSWORD`).

## Modes alternatifs

Les modes JWT et Basic restent disponibles pour les environnements de développement ou si le diocèse impose une contrainte spécifique :

- JWT : `WP_JWT_TOKEN`
- Basic : `WP_BASIC_USER` + `WP_BASIC_PASSWORD`

## Conséquences

- Aucun plugin tiers n'est requis côté WP pour Application Password.
- Le token peut être révoqué à tout moment sans impacter l'utilisateur principal.
- Le mode actif est configurable via `Settings.wpAuthMode` dans l'admin Payload.

## Références

- [WordPress Application Passwords documentation](https://make.wordpress.org/core/2020/11/05/application-passwords-guide/)
- Story 8.4
- `docs/ops/wp-sync-runbook.md`
