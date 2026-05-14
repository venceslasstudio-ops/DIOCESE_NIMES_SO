# Runbook — Veille obsèques

## Vue d'ensemble

Page publique `/veille-obseques` + numéro 24/7 (06 08 93 81 07) affiché dans le footer global et le hub `/demarches`.

## Contacts

| Rôle           | Contact                                        |
| -------------- | ---------------------------------------------- |
| Numéro urgence | 06 08 93 81 07                                 |
| Email alerte   | Configurable dans Payload → Contacts d'urgence |
| Admin Payload  | super-admin / prêtre                           |

## Architecture

- **Global Payload** : `contacts-urgence` (slug `contacts-urgence`)
  - `veilleObseques` : numéro téléphone (validé regex FR)
  - `email` : destinataire des formulaires urgents
  - `notes` : notes internes (ops)
- **Page** : `app/(frontend)/veille-obseques/page.tsx` (Server Component)
- **Formulaire** : `components/veille-obseques/urgent-contact-form.tsx` (Client Component)
- **API** : `app/api/veille-obseques/contact/route.ts`
  - Rate limit : 3 requêtes / IP / 10 min (Cloudflare KV)
  - Honeypot : champ `_website`
  - Email envoyé via Resend

## Procédures ops

### Changer le numéro d'urgence

1. Se connecter à l'admin Payload (`/admin`)
2. Aller dans **Globals → Contacts d'urgence**
3. Modifier le champ **Numéro veille obsèques (24/7)**
4. Le cache `contacts-urgence` est revalidé automatiquement

### Changer l'email de réception

1. Même section Payload
2. Modifier **Email de contact urgence**
3. Vérifier que l'email est bien autorisé par Resend (domaine vérifié)

### Répondre à un formulaire urgent

1. L'email est envoyé avec pour objet `[URGENT — Obsèques] Contact de <nom>`
2. Le téléphone du demandeur est dans le corps du mail
3. Appeler le demandeur dans l'heure (SLA interne)

### Incident : le formulaire ne fonctionne pas

1. Vérifier les logs (`veille-obseques.email-fail` ou `veille-obseques.rate-limit`)
2. Vérifier que `RESEND_API_KEY` est configuré
3. Vérifier que `RATE_LIMIT_KV` est bindé (Cloudflare)
4. Fallback : le numéro de téléphone est toujours affiché en direct

### Incident : spam massif

1. Le rate limit est actif (3/IP/10min)
2. Le honeypot bloque les bots basiques
3. Si nécessaire : augmenter le rate limit temporairement dans le code
4. Vérifier les logs pour ajuster

## Sécurité

- Pas de captcha (contrainte pastorale)
- Rate limit + honeypot = protection best-effort
- Pas de stockage des formulaires (seul l'email est envoyé)
- Aucune donnée persiste en base

## Tests

- **E2E** : `tests/e2e/veille-obseques.spec.ts`
- **A11y** : `tests/e2e/a11y/veille-obseques.spec.ts`
- **Integration** : `tests/integration/obseques-urgent-form.test.ts`
- **Unit** : `tests/unit/lib/veille-obseques/get-contact.test.ts`, `tests/unit/components/sticky-call-button.test.tsx`
