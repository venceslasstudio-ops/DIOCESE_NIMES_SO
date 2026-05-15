# Runbook — Digest Hebdomadaire : Envoi & Dépannage

## Vue d'ensemble

Le cron `0 21 * * 3` (mercredi 21h00 Europe/Paris) déclenche l'envoi du digest hebdomadaire.

**Pipeline :**

1. **18h00** — `newsletter-compose` compose le digest + envoie aux pilotes
2. **18h00–21h00** — validation humaine via lien 1-click dans l'email pilote
3. **21h00** — `newsletter-send` envoie à tous les destinataires opt-in

---

## États du DigestRun

| Status                | Signification                                |
| --------------------- | -------------------------------------------- |
| `composing`           | Composition en cours                         |
| `awaiting_validation` | En attente de validation humaine             |
| `validated`           | Validé — prêt pour l'envoi 21h               |
| `sending`             | Envoi en cours                               |
| `sent`                | Envoyé avec succès (≤ 10% erreurs)           |
| `error`               | > 10% erreurs lors de l'envoi                |
| `cancelled`           | Annulé (contenu vide ou annulation manuelle) |

---

## Scénarios d'incident

### 1. Digest non envoyé à 21h — action: `skipped_unvalidated`

**Cause :** Personne n'a validé le digest entre 18h et 21h, et `digestAutoValidateAfterHours = 0`.

**Actions :**

1. Aller dans `/admin/collections/digest-runs` → trouver le run de la semaine
2. Passer manuellement le status à `validated`
3. Relancer le cron manuellement : `curl -X POST https://[site]/api/cron/newsletter-send -H "Authorization: Bearer $CRON_INTERNAL_TOKEN"`

**Prévention :** Configurer `Settings.digestAutoValidateAfterHours = 2` pour auto-validation après 2h.

---

### 2. Digest partiel — beaucoup d'erreurs

**Symptômes :**

- `DigestRun.status = 'error'`
- `errorCount > 10% * recipientsCount`
- Notification in-app super-admins reçue

**Diagnostic :**

```bash
# Voir le résumé d'erreurs
SELECT error_summary FROM digest_runs WHERE week_iso = '2026-W20';
```

**Actions possibles :**

- Erreurs Resend 5xx (panne temporaire) → attendre et relancer (créer un nouveau run)
- Erreurs 4xx (emails invalides) → les destinataires seront exclus après 2 bounces

**⚠️ Ne pas relancer le même run** — l'idempotence empêche un double-envoi sur `status = 'sent'`, mais si status est `error`, relancer crée un doublon pour ceux qui ont déjà reçu l'email.

---

### 3. DigestRun bloqué en `sending`

**Cause :** Process interrompu pendant l'envoi.

**Actions :**

1. Vérifier dans `digest_deliveries` combien ont `status = 'sent'`
2. Décider si un envoi partiel est acceptable
3. Si non : passer le run à `error` manuellement, informer les abonnés non-atteints

---

### 4. Taux de bounce élevé (> 2%)

**Diagnostic :**

```sql
SELECT COUNT(*), status FROM digest_deliveries WHERE run_id = $runId GROUP BY status;
```

**Actions :**

- Vérifier si les emails proviennent de domaines temporaires
- Les utilisateurs avec 2 bounces consécutifs en 30j sont automatiquement désabonnés
- Contacter les super-admins pour nettoyage de la liste

---

## Configuration Resend

- **RESEND_BATCH_SIZE** (défaut: 50) — destinataires par batch parallèle
- **RESEND_BATCH_PAUSE_MS** (défaut: 500ms) — pause entre batches

**Calcul du temps d'envoi :**

- 2000 destinataires / 50 par batch = 40 batches
- 40 × 500ms pause + ~1s/batch envoi ≈ 60s total
- Target : p95 ≤ 120s

---

## Monitoring Logtail

Query recommandée : `op:digest.send.* | timeframe:7d`

Métriques à surveiller :

- `digest.send.done` → `success_rate = success / total` (target ≥ 95%)
- `digest.bounced` → taux sur 7j (target ≤ 2%)
- `digest.send.done` → `durationMs` p95 (target ≤ 90s pour 2000)

---

## Forcer un re-run manuel

```bash
# 1. Passer le run à 'validated' dans Payload admin
# 2. Appeler le cron manuellement
curl -X POST https://[SITE_URL]/api/cron/newsletter-send \
  -H "Authorization: Bearer $CRON_INTERNAL_TOKEN" \
  -H "Content-Type: application/json"
```
