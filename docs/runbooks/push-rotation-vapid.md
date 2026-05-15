# Runbook — Rotation des clés VAPID

## Quand faire une rotation ?

- Compromission suspectée de la clé privée VAPID
- Changement de provider push (migration FCM → autre)
- Rotation de routine (tous les 2-3 ans)

## Pré-requis

- Accès au gestionnaire de secrets du projet (Cloudflare / GitHub Secrets)
- Droits admin sur le dashboard Cloudflare Pages
- Possibilité de déployer un bandeau informatif (story 2.3 / paramètres globaux)

## Procédure

### 1. Annoncer la rotation (2 semaines avant)

Déployer un bandeau informatif (global settings) :

> "Une maintenance des notifications est prévue le [DATE]. Vous devrez peut-être réactiver vos notifications après cette date."

### 2. Générer une nouvelle paire de clés

```bash
pnpm dlx web-push generate-vapid-keys
```

Conserver la clé **publique** et **privée** dans un gestionnaire de mots de passe sécurisé.

### 3. Mettre à jour les variables d'environnement

| Variable            | Action                                 |
| ------------------- | -------------------------------------- |
| `VAPID_PUBLIC_KEY`  | Remplacer par la nouvelle clé publique |
| `VAPID_PRIVATE_KEY` | Remplacer par la nouvelle clé privée   |

Dans Cloudflare Pages → Production & Preview variables.

### 4. Redéployer

```bash
pnpm build:cf
```

Pousser le tag de release. Vérifier que `/api/push/vapid-public-key` retourne bien la nouvelle clé.

### 5. Invalider les anciennes subscriptions

Toutes les anciennes subscriptions deviendront invalides (les push servers refuseront les requêtes signées avec l'ancienne clé).

Exécuter un script d'effacement massif du champ `pushSubscription` :

```sql
UPDATE utilisateurs SET push_subscription = NULL;
```

Ou via Payload local :

```ts
const payload = await getPayload({ config })
const { docs } = await payload.find({ collection: 'utilisateurs', limit: 999 })
for (const u of docs) {
  await payload.update({ collection: 'utilisateurs', id: u.id, data: { pushSubscription: null } })
}
```

### 6. Informer les utilisateurs

Les utilisateurs verront le bouton « Activer les notifications » réapparaître. Le bandeau informatif peut être remplacé par :

> "Les notifications ont été réinitialisées. Cliquez ci-dessous pour les réactiver."

## Rollback

Si un problème survient après la rotation :

1. Restaurer immédiatement les anciennes variables d'environnement
2. Redéployer
3. Les subscriptions n'ayant pas été invalidées côté DB continueront de fonctionner

## Notes

- La rotation invalide **toutes** les subscriptions existantes — il n'y a pas de "migration douce"
- Le endpoint `/api/push/vapid-public-key` est public et cacheable (CDN) — attendre l'expiration du cache ou invalider le cache CDN après le déploiement
- Documenter la date de rotation dans ce runbook

## Historique

| Date        | Raison      | Clé publique prefix |
| ----------- | ----------- | ------------------- |
| _À remplir_ | _À remplir_ | _À remplir_         |
