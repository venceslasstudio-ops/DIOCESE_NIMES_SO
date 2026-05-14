# Runbook — Templates légaux (Story 9.7)

## Pré-requis

- Avoir les droits `super-admin` ou `pretre` dans Payload Admin.
- Connaitre le format semver (`major.minor.patch`, ex: `1.0.0`).

## Publier une mise à jour légale

1. Se connecter à `/admin`.
2. Aller dans **Globals → Conditions générales d'utilisation** (ou _Politique de confidentialité_ / _Mentions légales_).
3. Modifier le contenu si nécessaire.
4. **Bumper la version** :
   - `patch` (1.0.1) : faute d'orthographe, reformulation mineure — pas de re-acceptation.
   - `minor` (1.1.0) : ajout de section, précision — pas de re-acceptation.
   - `major` (2.0.0) : changement substantiel des droits/obligations — **re-acceptation obligatoire** pour tous les utilisateurs.
5. Mettre à jour la date d'entrée en vigueur et les notes de version.
6. Publier. Le hook vérifie automatiquement le bump semver.

## Déclencher un broadcast email (notification major bump)

Le cron `legal-broadcast` tourne quotidiennement à 9h. Si un major bump a été détecté :

- Le hook `maybeFlagMajorBump` positionne `LegalRevocationFlag.pendingBroadcast = true`.
- Le cron envoie un email à tous les utilisateurs et marque `broadcastCompleted = true`.

Pour forcer un broadcast immédiat :

```bash
curl -X POST "https://nimes-sud.catholique.fr/api/cron/legal-broadcast" \
  -H "Authorization: Bearer $CRON_INTERNAL_TOKEN"
```

## Vérifier l'état d'acceptation d'un utilisateur

Dans Payload Admin → Collections → Utilisateurs :

- Champs `cguAcceptedAt`, `cguAcceptedVersion`, `cguAcceptedIp`, `cguAcceptedUserAgent`
- Champs `confAcceptedAt`, `confAcceptedVersion`, `confAcceptedIp`, `confAcceptedUserAgent`

## Révoquer un consentement (super-admin uniquement)

1. Dans Payload Admin, éditer l'utilisateur.
2. Vider les champs `cguAcceptedAt` / `confAcceptedAt`.
3. Sauvegarder. Le middleware redirigera l'utilisateur vers `/onboarding/legal-update`.

## Rollback

Exécuter la migration down :

```bash
pnpm payload migrate:down
```

## Historique des versions

Chaque global conserve son historique dans le tableau `historique` (append-only, hook empêche la suppression).
Les pages `/cgu/historique`, `/mentions-legales/historique`, `/politique-de-confidentialite/historique` rendent cet historique public.
