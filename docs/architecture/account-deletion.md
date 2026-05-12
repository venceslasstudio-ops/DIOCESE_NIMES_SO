# Architecture — Suppression de compte (RGPD)

## Machine à états

```
[Actif] → POST /api/account/delete/request
  → [En attente confirmation] (token 24h)
    → GET /api/account/delete/confirm?t=…
      → [Confirmé] (J+30)
        → Cron daily 03:00 /api/cron/account-deletion-execute
          → [Supprimé] (anonymisé)
    → Cron daily 04:00 /api/cron/account-deletion-expire-pending
      → [Expiré] (retour Actif)
    → POST /api/account/delete/cancel
      → [Annulé] (retour Actif)
```

## Données anonymisées vs effacées

| Donnée               | Action                   | Justification            |
| -------------------- | ------------------------ | ------------------------ |
| nom                  | "Utilisateur supprimé"   | RGPD art.17              |
| email                | deleted-…@deleted.local  | Non réutilisable         |
| photo, bio, prefs    | Effacées                 | PII                      |
| annonces publiées    | Anonymisées (auteur lié) | Historique communautaire |
| commentaires         | Anonymisés via lookup    | Historique               |
| réactions            | Conservées (count)       | Pas de PII               |
| inscriptions futures | Annulées                 | Places libérées          |
| tokens calendrier    | Supprimés                | Sécurité                 |
| médias uploadés      | Supprimés Storage        | PII                      |
| Supabase Auth        | Supprimé (deleteUser)    | RGPD strict              |

## Politique de rétention

- Export ZIP : 7 jours (signed URL), puis suppression bucket
- Backup quotidien : 7 jours (récupération incident)
- Audit logs : conservés (preuve légale)
