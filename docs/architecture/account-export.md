# Architecture — Export RGPD (articles 15 & 20)

## Structure ZIP

```
export-<userId>-<timestamp>.zip
  README.txt
  profile.json
  preferences.json
  consents.json
  notifications.json
  audit-log.json
  inscriptions.json
  missions.json
  intentions.json
  reactions.json
  blocked-users.json
  calendar-tokens.json
  annonces/<id>.json
  commentaires/<id>.json
  messages/thread-<id>.json
```

## Sources de données

| Fichier       | Source                          | Filtre                          |
| ------------- | ------------------------------- | ------------------------------- |
| profile       | Payload `utilisateurs`          | exclut `pushSubscription`       |
| annonces      | Payload `annonces`              | `auteur = user.id`              |
| commentaires  | Supabase `annonce_commentaires` | `user_id = supabaseUid`         |
| réactions     | Supabase `annonce_reactions`    | `user_id = supabaseUid`         |
| messages      | Supabase `messages`             | sent + received (résumé)        |
| notifications | Payload `notifications`         | 30 derniers jours               |
| audit-log     | Payload `audit-logs`            | `userId` ou `targetId`          |
| tokens        | Payload `calendar-tokens`       | `user = user.id` (sans `token`) |

## Limites

- Messages reçus : résumé 200 caractères + initiales expéditeur (sauf profil public). Voir ADR-024.
- Taille ZIP : si > 100 MB → envisager split (non implémenté).
- Archivage : `archiver` n'est pas compatible CF Pages natif ; l'export est généré en JSON structuré.

## Procédure de réingestion

Si un user demande la suppression d'un export déjà téléchargé :

1. Le ZIP expire automatiquement après 7 jours.
2. L'admin peut forcer la suppression du bucket Supabase Storage manuellement.
3. Aucune copie n'est conservée en dehors du bucket privé.
