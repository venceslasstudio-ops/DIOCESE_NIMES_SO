# Runbook — Digest hebdomadaire

## Pré-requis

- Accès Payload admin `super-admin`.
- Variable `DIGEST_UNSUBSCRIBE_SECRET` configurée dans les environnements serveur.
- Variables Resend configurées avant les stories d'envoi final 5.9/5.10.

## Vérifier le rendu local

```bash
pnpm email:check
```

Le script rend la fixture digest et échoue si le HTML dépasse 102 kB ou si le footer obligatoire est absent.

## Prévisualiser un digest

Endpoint : `POST /api/digest/preview`.

Body :

```json
{
  "weekISO": "2026-W19",
  "recipientId": 1
}
```

Réponse attendue : `subject`, `preheader`, `html`, `text`, `recipientPreview`.

Aucun email n'est envoyé par cet endpoint.

## Valider ou annuler un run

Page : `/admin/digest`.

- Run `awaiting_validation` : aperçu iframe + actions `Valider l'envoi` et `Annuler`.
- Run `sent` : stats `recipientsCount`, `successCount`, `errorCount`.
- Seul `super-admin` peut valider ou annuler.

## Relancer un run échoué

1. Ouvrir Payload admin → collection `digest-runs`.
2. Identifier le run par `weekISO`.
3. Vérifier `status`, `errorCount`, `previewSnapshot`.
4. Si le snapshot est correct, repasser le run en `awaiting_validation` ou créer un nouveau run via la story cron 5.9.
5. Revalider depuis `/admin/digest`.

## Annuler un run

1. Ouvrir `/admin/digest`.
2. Cliquer `Annuler` sur le run en attente.
3. Vérifier `status = cancelled` et `cancelledReason`.

## Désabonnement utilisateur

Les liens email pointent vers `/api/digest/unsubscribe?token=...&userId=...&weekISO=...`.

Le endpoint :

- vérifie le HMAC avec `DIGEST_UNSUBSCRIBE_SECRET` ;
- refuse les tokens invalides ou mal formés ;
- met `emailDigestOptIn = false` ;
- met `notifPrefs.digestEmail.enabled = false`.

## Logs à consulter

Rechercher les opérations suivantes dans Logtail/Pino :

- `digest.compose`
- `digest.empty_snapshot`
- `digest.compose.error`
- `digest.render`
- `digest.unsubscribe`
- `digest.preview`

## Incidents fréquents

| Symptôme                | Cause probable                      | Action                                   |
| ----------------------- | ----------------------------------- | ---------------------------------------- |
| Preview 401             | rôle utilisateur insuffisant        | utiliser `super-admin` ou `pretre`       |
| Preview 429             | rate-limit KV                       | attendre le `Retry-After`                |
| Email vide pour un user | aucun contenu après filtre paroisse | skip attendu en story d'envoi            |
| Unsubscribe 403         | token invalide ou secret changé     | vérifier `DIGEST_UNSUBSCRIBE_SECRET`     |
| Gmail clip              | HTML > 102 kB                       | réduire `DIGEST_LIMITS` ou contenu rendu |

## Rollback

La story 5.5 ne déclenche pas d'envoi final. Pour rollback :

1. désactiver les futures routes cron d'envoi si elles existent ;
2. laisser les `digest-runs` existants en lecture ;
3. repasser les runs non envoyés en `cancelled` ;
4. garder `/api/digest/unsubscribe` actif pour respecter les liens déjà générés.
