# Architecture — Newsletter publique (Story 5.7)

## Vue d'ensemble

La newsletter publique permet à tout fidèle du diocèse de s'inscrire sans créer de compte, via un **double opt-in RGPD** (confirmation par email obligatoire).

---

## Flow opt-in

```
Visiteur → POST /api/newsletter/subscribe
                  ↓
         [Validation Zod + honeypot + rate-limit]
                  ↓
         Crée NewsletterSubscriber (status: pending_confirmation)
         Génère token HMAC 24 chars
                  ↓
         Resend → email newsletter-confirm.tsx
                  ↓
Fidèle clique le lien → GET /api/newsletter/confirm?token=&email=
                  ↓
         Vérifie token HMAC (timing-safe) + expiration 24h
                  ↓
         status → confirmed, confirmedAt set
                  ↓
         Redirect → /newsletter/confirmation-reussie
```

---

## Flow désabonnement

```
Lien "Se désabonner" (email) → GET /api/newsletter/unsubscribe?token=&email=
                  ↓
         Redirect → /newsletter/desabonnement (page avec bouton POST)
                  ↓
POST /api/newsletter/unsubscribe (corps : token + email)
                  ↓
         Vérifie token HMAC
         status → unsubscribed, unsubscribedAt set
                  ↓
         Redirect → /newsletter/desabonne
```

### RFC 8058 — 1-click (Gmail / Yahoo / Outlook)

Chaque email envoyé inclut les headers :

```
List-Unsubscribe: <mailto:unsubscribe@nimes-sud.catholique.fr>, <https://…/api/newsletter/unsubscribe-one-click?token=…>
List-Unsubscribe-Post: List-Unsubscribe=One-Click
```

L'endpoint `POST /api/newsletter/unsubscribe-one-click` applique le désabonnement **sans confirmation utilisateur** (le fournisseur mail envoie automatiquement ce POST quand l'utilisateur clique son bouton natif).

---

## Flow bounce / complaint

```
Resend → POST /api/webhook/resend (signature HMAC vérifiée)
         email.bounced  → status: bounced
         email.complained → status: unsubscribed
         email.delivered → lastEmailSentAt
         email.opened    → lastEmailOpenedAt
```

---

## Token HMAC

```ts
token = HMAC-SHA256(
  key: NEWSLETTER_TOKEN_SECRET,
  data: `${email.toLowerCase()}:${subscribedAt.toISOString()}`
).hex().slice(0, 24)
```

- Token de 24 chars hexadécimaux.
- Expire après 24 h (vérification via `Date.now() - subscribedAt`).
- Usage unique : une fois `confirmedAt` positionné, le token n'est plus valide.
- Comparaison **timing-safe** (`crypto.timingSafeEqual`) pour éviter les timing attacks.

---

## Sécurité

| Risque             | Mitigation                                             |
| ------------------ | ------------------------------------------------------ |
| Spam inscription   | Rate-limit IP : 5 req/10 min (KV)                      |
| Bot inscription    | Honeypot field `website_url` (réponse 200 silencieuse) |
| Enumération emails | Réponse identique côté front ("Vérifie ta boîte")      |
| Token forgery      | HMAC + timing-safe compare                             |
| Token replay       | `confirmedAt` empêche réutilisation                    |
| IP brute dans DB   | Hash : `SHA256(NEWSLETTER_IP_SALT + ip).slice(0, 24)`  |
| PII logs           | Email loggé uniquement en hash 12 chars                |

---

## Collection Payload : `newsletter-subscribers`

| Champ              | Type                     | Notes                                                          |
| ------------------ | ------------------------ | -------------------------------------------------------------- |
| email              | email (unique)           | Index case-insensitive via colonne générée `email_lc`          |
| prenom             | text (max 60)            | Optionnel                                                      |
| paroissePrincipale | relationship → paroisses | Optionnel                                                      |
| status             | select                   | `pending_confirmation \| confirmed \| unsubscribed \| bounced` |
| confirmationToken  | text                     | HMAC 24 chars, nettoyé après confirmation                      |
| source             | select                   | Analytics : origine inscription                                |
| consentVersion     | text                     | Version texte RGPD (ex: `2026-05-v1`)                          |
| ipHash             | text                     | Hash sel+IP (24 chars)                                         |
| subscribedAt       | date                     | Auto, utilisé pour calculer expiration token                   |
| confirmedAt        | date                     | Positionné lors de la confirmation                             |
| unsubscribedAt     | date                     | Conservé (trace RGPD)                                          |
| bouncedAt          | date                     | Via webhook Resend                                             |

---

## Variables d'environnement

| Variable                  | Obligatoire | Notes                       |
| ------------------------- | ----------- | --------------------------- |
| `NEWSLETTER_TOKEN_SECRET` | Oui (prod)  | `openssl rand -hex 32`      |
| `NEWSLETTER_IP_SALT`      | Oui (prod)  | `openssl rand -hex 16`      |
| `RESEND_WEBHOOK_SECRET`   | Oui (prod)  | Dashboard Resend → Webhooks |
| `RESEND_API_KEY`          | Oui (prod)  | Existant                    |
