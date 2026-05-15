# Runbook — Digest hebdomadaire : flow pilote & validation humaine

## Vue d'ensemble

Chaque mercredi, deux crons orchestrent l'envoi du digest hebdomadaire :

| Heure | Endpoint                       | Rôle                                                        |
| ----- | ------------------------------ | ----------------------------------------------------------- |
| 18h00 | `/api/cron/newsletter-compose` | Compose le digest + envoie la version pilote aux relecteurs |
| 21h00 | `/api/cron/newsletter-send`    | Envoie le digest à tous les abonnés (si validé)             |

La fenêtre 18h–21h est la **fenêtre de validation humaine**. L'équipe rédaction dispose de 3 heures pour :

1. Lire la version pilote reçue par email
2. Vérifier le contenu (pas de bug, pas de contenu mal modéré, ton juste)
3. Cliquer « Valider » ou « Annuler »

## Groupe pilote

Le groupe pilote est composé de :

- Tous les **super-admins** et **prêtres** actifs dans l'application
- Les **emails additionnels** configurés dans `Settings > digestPilotEmails` (max 10 au total)

> La validation n'est possible qu'avec un compte `super-admin` ou `pretre` actif au moment du click.

## Validation 1-click

L'email pilote contient deux boutons :

- **✅ Valider l'envoi** — lien HMAC signé vers `/api/digest/validate`
- **❌ Annuler** — lien HMAC signé vers `/api/digest/cancel`

Le token est valide **24 heures**. Si personne n'a validé avant 21h00, le cron `newsletter-send` (story 5.10) vérifie `digestAutoValidateAfterHours` dans Settings :

- **0 (défaut)** : l'envoi est bloqué — envoyer un message à l'équipe.
- **> 0** : validation automatique si `composedAt + N heures < 21h00`.

## Dashboard admin

Accéder à `/admin/digest` pour voir tous les runs récents.
Chaque run a une page détail : `/admin/digest/[runId]`

Statuts possibles :

| Statut                | Description                              |
| --------------------- | ---------------------------------------- |
| `composing`           | Composition en cours                     |
| `awaiting_validation` | En attente de validation humaine         |
| `validated`           | Validé — sera envoyé à 21h00             |
| `sending`             | Envoi en cours                           |
| `sent`                | Envoyé avec succès                       |
| `cancelled`           | Annulé (manuellement ou cause technique) |
| `error`               | Erreur lors de la composition            |

## Annuler en urgence

Si le digest a été validé mais qu'une erreur a été détectée avant 21h00 :

1. Aller sur `/admin/digest/[runId]`
2. Cliquer **❌ Annuler malgré tout**

Si le cron 21h a déjà démarré (`status: sending`) :

- Il n'est **plus possible d'annuler depuis le dashboard**
- Contacter Samy pour stopper le cron CF Worker en urgence

## Variables d'environnement

| Variable                         | Description                                              | Obligatoire |
| -------------------------------- | -------------------------------------------------------- | ----------- |
| `DIGEST_VALIDATION_TOKEN_SECRET` | Secret HMAC pour les tokens validate/cancel (≥ 32 chars) | Oui en prod |
| `CRON_INTERNAL_TOKEN`            | Bearer token pour authentifier les crons CF Workers      | Oui         |
| `DISABLE_PILOT_SEND`             | `true` pour désactiver l'envoi pilote (dev/test)         | Non         |

Générer le secret : `openssl rand -hex 32`

## Surveillance

Logs Pino à surveiller :

```
digest.compose.start     — début composition
digest.compose.done      — composition OK
digest.compose.skipped_empty — snapshot vide, run cancelled
digest.pilot.sent        — emails pilote envoyés
digest.validated         — run validé par un relecteur
digest.cancelled         — run annulé
digest.compose.error     — erreur composition → run status=error
```

## FAQ

**Q : Le digest n'a pas été envoyé ce mercredi, pourquoi ?**
→ Vérifier le statut du run dans `/admin/digest`. Si `awaiting_validation` à 21h et `digestAutoValidateAfterHours=0`, personne n'a validé et le cron 5.10 a bloqué l'envoi.

**Q : Le run est en `error`, que faire ?**
→ Relancer manuellement avec `curl -X POST -H "Authorization: Bearer $CRON_INTERNAL_TOKEN" $SITE_URL/api/cron/newsletter-compose`. Un nouveau run sera créé (l'ancien run en error n'est pas idempotent).

**Q : Je reçois l'email pilote mais le bouton « Valider » dit « Token expiré » ?**
→ Le token a une durée de vie de 24h. Les tokens pilote 18h expirent à 18h du lendemain — bien après 21h00. Si ça arrive, le token a été réutilisé après expiration.
