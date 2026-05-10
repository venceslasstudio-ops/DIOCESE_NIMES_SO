# Story 5.7 : Newsletter publique (opt-in fidèles diocèse, page d'inscription)

Status: backlog

## Story

En tant que **fidèle du diocèse de Nîmes (paroissien ou non encore inscrit)**,
je veux **m'inscrire à la newsletter Nîmes Sud-Ouest depuis une page publique simple, recevoir un email de confirmation (double opt-in RGPD), et pouvoir me désabonner en un click**,
afin de **rester informé des actualités sans avoir à créer un compte ni installer la PWA**.

## Acceptance Criteria

1. **AC-1 — Collection Payload `NewsletterSubscribers`** :
   - Champs :
     - `email` : email required, unique (case-insensitive index).
     - `prenom` : text optional (≤ 60 char).
     - `paroissePrincipale` : relationship `paroisses` optional.
     - `status` : select `'pending_confirmation' | 'confirmed' | 'unsubscribed' | 'bounced'` (default `pending_confirmation`).
     - `confirmationToken` : text (HMAC, 24 char) — utilisé pour valider opt-in et désabonner.
     - `subscribedAt` : date auto.
     - `confirmedAt`, `unsubscribedAt`, `bouncedAt`.
     - `source` : select `'iOS install prompt' | 'page newsletter' | 'footer signup' | 'inscription compte' | 'admin'` (analytics).
     - `consentVersion` : text (version du texte consentement RGPD au moment de l'opt-in).
     - `ipHash` : text (hash sel + IP au moment opt-in — RGPD trace, pas IP brute).
     - `lastEmailSentAt`, `lastEmailOpenedAt`, `lastEmailBouncedAt`.
   - Index unique (lowercased) sur `email` (migration avec trigger ou colonne computed `email_lc`).
   - Access control : super-admin + pretre lecture, écriture via API uniquement (pas d'admin direct sauf super-admin).

2. **AC-2 — Endpoint `POST /api/newsletter/subscribe`** :
   - Public (pas d'auth).
   - Body Zod : `{ email: string; prenom?: string; paroisseSlug?: string; source: NewsletterSource; consentChecked: true }` (consentement boolean obligatoire).
   - Rate-limit IP-based : `5 req / 10 min / IP` (KV) → empêche scraping.
   - Honeypot field anti-bot : `website_url` doit être vide (ajouté côté form, vérifié côté API).
   - Si email existe déjà :
     - status `pending_confirmation` → resend confirmation email (rate-limit 1/min).
     - status `confirmed` → renvoie `200 { ok: true, action: 'already_subscribed' }`.
     - status `unsubscribed` → réactive en `pending_confirmation` + send confirmation (re-opt-in).
     - status `bounced` → 422 + message « Cet email semble invalide ».
   - Sinon : crée subscriber `pending_confirmation` + génère token + envoie email confirmation Resend.
   - Réponse `200 { ok: true, action: 'created' | 'resent' | 'reactivated' | 'already_subscribed' }`.

3. **AC-3 — Email confirmation `emails/newsletter-confirm.tsx`** :
   - Template React Email simple : titre, paragraphe d'introduction, **gros bouton « Je confirme »** → `https://{site}/api/newsletter/confirm?token={token}&email={email}`.
   - Mention RGPD : « En confirmant, tu acceptes de recevoir nos communications. Tu pourras te désabonner à tout moment ».
   - Plain-text fallback.
   - Subject : « Confirme ton inscription — Paroisse Nîmes Sud-Ouest ».

4. **AC-4 — Endpoint `GET /api/newsletter/confirm?token=&email=`** :
   - Vérifie token HMAC (timing-safe).
   - Si valide + status `pending_confirmation` → passe `confirmed`, set `confirmedAt`, redirige vers `/newsletter/confirmation-reussie`.
   - Si déjà `confirmed` → redirige vers `/newsletter/deja-inscrit`.
   - Si invalide / expired (>24 h) → redirige `/newsletter/lien-invalide` + status 400.
   - Token usage unique : tag `confirmedAt` empêche réutilisation.

5. **AC-5 — Endpoint `POST /api/newsletter/unsubscribe`** + `GET` (lien email) :
   - GET avec `?token=&email=` → page de confirmation 1-click avec bouton « Confirmer le désabonnement » (CASL/CAN-SPAM list-unsubscribe).
   - POST → applique : status `unsubscribed`, `unsubscribedAt`, conserve l'email (RGPD : log de désabonnement).
   - Header `List-Unsubscribe: <mailto:unsubscribe@...>, <https://.../api/newsletter/unsubscribe-one-click?token=...>` + `List-Unsubscribe-Post: List-Unsubscribe=One-Click` (RFC 8058) sur **chaque email** envoyé.
   - Endpoint `POST /api/newsletter/unsubscribe-one-click` (RFC 8058) — pas de confirmation user, applique direct.

6. **AC-6 — Page publique `/newsletter`** :
   - Server Component : explique la newsletter (1 paragraphe + 3 bullets) + form inline.
   - Form Client Component (avec react-hook-form + Zod) :
     - Email (required).
     - Prénom (optional).
     - Paroisse principale (select 5 paroisses + « Aucune préférence »).
     - Checkbox « J'accepte de recevoir la newsletter… (texte consentement) » — required.
     - Honeypot field hidden.
     - Submit → `<SubmitButton>` avec loading state.
   - Success state : « ✉️ Vérifie ta boîte mail pour confirmer » + lien resend.
   - Error states : email invalide / déjà inscrit / rate-limited.
   - SEO : metadata `<title>`, `<meta description>`, OG image.
   - A11y : labels, error messages aria-described, focus management.

7. **AC-7 — Pages utilitaires** :
   - `/newsletter/confirmation-reussie` : « 🎉 Merci, ton inscription est confirmée ».
   - `/newsletter/deja-inscrit` : « Tu es déjà inscrit ✨ ».
   - `/newsletter/lien-invalide` : « Le lien a expiré, demande un nouveau lien » + form re-saisie.
   - `/newsletter/desabonnement` : page POST 1-click.
   - `/newsletter/desabonne` : confirmation visuelle.

8. **AC-8 — Webhook Resend bounce/complaint** :
   - Endpoint `POST /api/webhook/resend` (existe peut-être déjà — sinon le créer ici) avec validation signature (`Resend-Signature` HMAC).
   - Sur event `bounced` ou `complained` : trouve subscriber par email → status `bounced` (ou `unsubscribed` si complained).
   - Empêche les futurs envois (cf. story 5.10).
   - Sur event `delivered` / `opened` : update `lastEmailSentAt` / `lastEmailOpenedAt` (si on veut tracker — cf. ADR sur tracking).

9. **AC-9 — Tests** :
   - **Unit** API subscribe :
     - Création OK.
     - Email existant pending → resend.
     - Email existant confirmed → already_subscribed.
     - Honeypot rempli → 200 silencieux (pas d'erreur visible bot).
     - Rate-limit IP.
   - **Unit** API confirm/unsubscribe.
   - **Unit** webhook Resend signature.
   - **Integration** end-to-end : subscribe → check token DB → confirm → check status confirmed.
   - **Playwright** `tests/e2e/newsletter.spec.ts` :
     - Form public submit happy path (email mock).
     - Email invalide message inline.
     - Honeypot ignoré.
     - 1-click unsubscribe page.

10. **AC-10 — Documentation** :
    - `docs/architecture/newsletter-publique.md` : flow opt-in / confirm / unsubscribe / bounce.
    - Runbook `docs/runbooks/newsletter-bounce-handling.md`.
    - ADR : pourquoi double opt-in vs single opt-in (RGPD CNIL FR + meilleure deliverability).

## Tasks / Subtasks

- [ ] **Task 1 — Collection NewsletterSubscribers + migration** (AC #1)
  - [ ] 1.1 `collections/NewsletterSubscribers.ts`.
  - [ ] 1.2 Migration index unique email lowercased.
  - [ ] 1.3 Types générés.

- [ ] **Task 2 — Endpoint subscribe** (AC #2)
  - [ ] 2.1 `app/api/newsletter/subscribe/route.ts`.
  - [ ] 2.2 Honeypot + rate-limit KV.
  - [ ] 2.3 Logique branches (création / re-send / réactivation / etc.).

- [ ] **Task 3 — Email confirmation** (AC #3)
  - [ ] 3.1 `emails/newsletter-confirm.tsx`.
  - [ ] 3.2 `lib/notifications/send-newsletter-confirm.ts` (Resend).

- [ ] **Task 4 — Confirm / Unsubscribe endpoints** (AC #4, #5)
  - [ ] 4.1 GET confirm + redirect.
  - [ ] 4.2 GET/POST unsubscribe + 1-click RFC 8058.
  - [ ] 4.3 Headers List-Unsubscribe.

- [ ] **Task 5 — Pages publiques** (AC #6, #7)
  - [ ] 5.1 `/newsletter/page.tsx` + form Client.
  - [ ] 5.2 4 pages utilitaires (confirmation-reussie, deja-inscrit, lien-invalide, desabonne).
  - [ ] 5.3 SEO metadata.

- [ ] **Task 6 — Webhook Resend** (AC #8)
  - [ ] 6.1 Endpoint avec vérification signature.
  - [ ] 6.2 Mapping events → subscriber status.

- [ ] **Task 7 — Tests** (AC #9)

- [ ] **Task 8 — Documentation** (AC #10)

## Dev Notes

### Pourquoi double opt-in obligatoire ?

- CNIL France recommande explicitement le double opt-in pour newsletter.
- Resend reputation score : double opt-in améliore deliverability.
- Empêche l'inscription de tiers à votre insu.
- → Non négociable.

### Réutilisation depuis story 5.6

L'endpoint `POST /api/newsletter/subscribe` est appelé aussi par `<DigestOptInDialog>` (story 5.6) avec `source: 'iOS install prompt'`. Pas de duplication de logique.

### Token HMAC confirmation

```ts
function makeConfirmToken(email: string, subscribedAt: Date) {
  const secret = getEnv().NEWSLETTER_TOKEN_SECRET
  return createHmac('sha256', secret)
    .update(`${email.toLowerCase()}:${subscribedAt.toISOString()}`)
    .digest('hex').slice(0, 24)
}
```
Variable `NEWSLETTER_TOKEN_SECRET` à ajouter env. Token expire 24 h (vérification : `Date.now() - subscribedAt < 24*3600*1000`).

### List-Unsubscribe RFC 8058 (1-click)

Headers obligatoires sur **chaque email** newsletter envoyé (et aussi digest story 5.5) :
```
List-Unsubscribe: <mailto:unsubscribe@nimes-sud.catholique.fr?subject=unsubscribe>, <https://nimes-sud.catholique.fr/api/newsletter/unsubscribe-one-click?token=XXX&email=YYY>
List-Unsubscribe-Post: List-Unsubscribe=One-Click
```
Gmail/Yahoo/Outlook affichent un bouton « Se désabonner » natif → réduit le risque spam complaints.

### Pièges à éviter

- ❌ Ne **PAS** logger l'email en clair dans Pino (PII directe — utiliser hash 12 char ou redact).
- ❌ Ne **PAS** ne **rien faire** sur honeypot rempli — répondre 200 silencieux pour ne pas signaler aux bots.
- ❌ Ne **PAS** oublier le case-insensitive sur `email` (deux comptes pour `Foo@x.com` et `foo@x.com` = bug).
- ❌ Ne **PAS** supprimer le subscriber au unsubscribe — garder pour conformité (RGPD trace) + éviter ré-inscription bot massive.
- ❌ Ne **PAS** envoyer aux statuts `bounced` / `unsubscribed` (story 5.10 doit filtrer).
- ❌ Ne **PAS** stocker l'IP brute (RGPD) — uniquement hash sel + IP.
- ⚠️ Ne pas oublier les headers `List-Unsubscribe` sur le digest aussi (story 5.5 doit les inclure).
- ⚠️ Tester deliverability : envoyer à boîtes test Gmail/Outlook/Yahoo + vérifier Inbox vs Spam.

### Project Structure Notes

```
collections/NewsletterSubscribers.ts             (nouveau)
migrations/<ts>_newsletter_subscribers.ts         (nouveau)
app/api/newsletter/
  subscribe/route.ts                              (nouveau)
  confirm/route.ts                                (GET)
  unsubscribe/route.ts                            (GET + POST)
  unsubscribe-one-click/route.ts                  (POST RFC 8058)
app/api/webhook/resend/route.ts                   (nouveau ou modifié)
app/(frontend)/newsletter/
  page.tsx
  newsletter-form.tsx                             (Client)
  confirmation-reussie/page.tsx
  deja-inscrit/page.tsx
  lien-invalide/page.tsx
  desabonnement/page.tsx
  desabonne/page.tsx
emails/newsletter-confirm.tsx                     (nouveau)
lib/newsletter/
  tokens.ts                                       (HMAC helpers)
  send-confirm.ts                                 (Resend wrapper)
docs/architecture/newsletter-publique.md
docs/runbooks/newsletter-bounce-handling.md
tests/...
```

### References

- [Source: lib/env.ts — RESEND_API_KEY]
- [Source: emails/digest-week.tsx (story 5.5 — pattern Resend templates)]
- [Source: app/api/cron/* (pattern auth bearer)]
- [Source: lib/rate-limit/kv.ts]
- [RGPD CNIL — recommandations newsletter]
- [RFC 8058 — List-Unsubscribe One-Click]
- [Resend webhook docs]

### Library/Framework Requirements

- `react-hook-form`, `@hookform/resolvers/zod` (déjà sur le projet ou à ajouter).
- `resend` (déjà).
- `@react-email/components` (déjà).

### Testing Requirements

- Vitest unit + integration.
- Playwright Chromium.
- Test deliverability manuel checklist en runbook.

## Security Requirements

- **Honeypot** anti-bot.
- **Rate-limit IP-based** + **rate-limit user-based** au confirm endpoint (5/min).
- **Token HMAC** signature stricte + expiration 24 h.
- **No email in log** : hash 12 char (sha256(email)).
- **IP hash** : `sha256(salt + ip)` — pas IP brute.
- **CSRF** : POST endpoints vérifient Origin.
- **CAN-SPAM / RGPD** :
  - Adresse postale dans chaque email (intro confirm + footer digest).
  - List-Unsubscribe headers.
  - Lien désabonnement obligatoire.
  - Conservation des données : 3 ans après dernier engagement (CNIL — documenté ADR).
- **Resend webhook signature** : vérification HMAC via `RESEND_WEBHOOK_SECRET`.
- **Email enumeration** : si email existe, NE PAS divulguer côté front public — réponse identique (« Vérifie ta boîte »).

## Performance Budget

- `POST /api/newsletter/subscribe` p95 ≤ **300 ms** (1 query + 1 send Resend ~200 ms).
- `GET /api/newsletter/confirm` p95 ≤ **80 ms** (1 update).
- Page `/newsletter` LCP ≤ **1.5 s** mobile.
- Bundle page ≤ **15 kB gzip**.

## Observability Requirements

- Log Pino `info` `newsletter.subscribe` : `{ source, paroisseSlug, action }` (pas d'email).
- Log Pino `info` `newsletter.confirmed` : `{ subscriberId }`.
- Log Pino `info` `newsletter.unsubscribe` : `{ subscriberId, source }`.
- Log Pino `warn` `newsletter.honeypot_triggered` : `{ ipHash }`.
- Log Pino `info` `newsletter.bounce` / `complained` (webhook).
- Plausible events : `Newsletter Subscribe Submit`, `Newsletter Confirm`.
- Métrique : taux conversion subscribe → confirmed (à monitorer dans dashboard Logtail).

## Quality Gates (Definition of Done)

**Code & Build**
- [ ] `pnpm lint` 0 erreur, 0 warning
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass
- [ ] `gitleaks` 0 secret

**Tests**
- [ ] `pnpm test` 100 % vert
- [ ] Coverage ≥ **90 %** sur `lib/newsletter/**`, API routes.
- [ ] Playwright happy path + edge cases.

**RGPD / Deliverability**
- [ ] Double opt-in fonctionnel.
- [ ] List-Unsubscribe headers présents (test asserté).
- [ ] Adresse postale dans email.
- [ ] Lien désabonnement vérifié.
- [ ] Pas d'email enumeration côté public.
- [ ] IP hashée (jamais brute).

**Sécurité**
- [ ] Token HMAC + expiration 24 h.
- [ ] Webhook Resend signature vérifiée.
- [ ] Honeypot actif.
- [ ] Rate-limit IP + user.

**Documentation**
- [ ] `docs/architecture/newsletter-publique.md`.
- [ ] Runbook bounce.
- [ ] ADR double opt-in.
- [ ] PR : screenshots form + emails (clair/sombre).

## Dev Agent Record

### Agent Model Used
_À remplir par Kimi 2.6_

### Debug Log References
_À remplir_

### Completion Notes List
- [ ] Fichiers commités _(Accord 6)_

### File List
_À remplir_

### Review Findings
_À remplir lors de la revue Kimi 2.6_

## Change Log
- 2026-05-10 : Story créée pour Epic 5.
