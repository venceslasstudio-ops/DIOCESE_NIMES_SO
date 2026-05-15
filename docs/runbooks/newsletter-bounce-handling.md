# Runbook — Gestion des bounces newsletter

## Contexte

Les bounces et complaints sont reçus automatiquement via le webhook `POST /api/webhook/resend`.
Ce runbook documente les actions manuelles à effectuer en cas de problème.

---

## Types d'événements

| Événement Resend   | Action automatique             | Status résultant |
| ------------------ | ------------------------------ | ---------------- |
| `email.bounced`    | Passe subscriber en `bounced`  | Plus aucun envoi |
| `email.complained` | Passe en `unsubscribed`        | Plus aucun envoi |
| `email.delivered`  | Met à jour `lastEmailSentAt`   | Inchangé         |
| `email.opened`     | Met à jour `lastEmailOpenedAt` | Inchangé         |

---

## Vérifier la config du webhook Resend

1. Dashboard Resend → **Webhooks**
2. URL : `https://nimes-sud.catholique.fr/api/webhook/resend`
3. Events à activer : `email.bounced`, `email.complained`, `email.delivered`, `email.opened`
4. Copier le **Signing Secret** → `RESEND_WEBHOOK_SECRET` dans CF Pages

---

## Investiguer un bounce

```bash
# Chercher le subscriber dans Payload Admin
# /admin/collections/newsletter-subscribers?where[email][equals]=email@example.com

# Ou via Resend Dashboard → Emails → filtrer par statut bounced
```

**Causes fréquentes d'un bounce hard :**

- Email inexistant (typo à l'inscription)
- Boîte pleine (soft bounce → Resend reclassifie en hard après N tentatives)
- Domaine inexistant

**Ne pas réactiver manuellement** un subscriber `bounced` sans confirmation que l'email est valide — risque de dégrader la réputation d'envoi.

---

## Réactiver un subscriber bounced (exception)

Si le fidèle confirme que son email est valide (ex: il s'est trompé de domaine) :

1. **Admin Payload** → newsletter-subscribers → trouver le subscriber
2. Passer le `status` à `pending_confirmation`
3. Effacer `bouncedAt`
4. Le fidèle doit re-soumettre le formulaire `/newsletter` → un nouvel email de confirmation sera envoyé

---

## Seuils d'alerte

| Métrique              | Seuil alerte | Action                              |
| --------------------- | ------------ | ----------------------------------- |
| Taux bounce > 2%      | Urgent       | Vérifier qualité liste + formulaire |
| Taux complaint > 0.1% | Urgent       | Vérifier fréquence envoi + contenu  |
| Webhook error 401     | Immédiat     | Vérifier `RESEND_WEBHOOK_SECRET`    |

Monitorer dans **Logtail** avec les filtres :

- `msg: "newsletter.bounce"`
- `msg: "newsletter.complained"`

---

## Conservation des données (RGPD)

- Les subscribers désabonnés sont conservés 3 ans après `unsubscribedAt` (trace consentement CNIL).
- Les subscribers bouncés sont conservés 1 an.
- La suppression automatique est gérée par le cron RGPD (à implémenter en Epic 6).
- **Ne jamais supprimer immédiatement** — garder `email + status + dates` pour audit.
