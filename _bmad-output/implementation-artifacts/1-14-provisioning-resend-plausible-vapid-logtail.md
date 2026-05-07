# Story 1.14 : Provisioning Resend + Plausible + VAPID + Logtail

Status: done

## Story

En tant que **développeur principal**,
je veux **provisionner les services tiers (Resend pour email transactionnel + newsletter, Plausible pour l'analytics cookie-less, VAPID keys pour Web Push, Logtail pour les logs structurés) et les intégrer proprement avec des helpers réutilisables**,
afin que **les stories suivantes (auth emails, newsletter, push, observabilité) puissent juste consommer ces services sans réinitialisation, et que tout soit configuré de manière sécurisée et documentée**.

## Acceptance Criteria

1. **AC-1** **Resend** :
   - Compte créé, domaine `nimes-sud.catholique.fr` (ou sous-domaine `mail.nimes-sud.catholique.fr`) ajouté + DNS records vérifiés (SPF, DKIM, DMARC, Return-Path)
   - API key créée (scope: full access) → `RESEND_API_KEY` secret
   - Adresse expéditrice : `noreply@nimes-sud.catholique.fr` + reply-to `contact@nimes-sud.catholique.fr` (à définir)
   - Test email manuel envoyé OK
   - **Note : domaine pas encore actif, à anticiper avec un sous-domaine de staging d'abord (`paroisse-nimes-sud.pages.dev`)**
2. **AC-2** Helper `lib/email/resend.ts` :
   - Singleton `getResendClient()` avec API key
   - Helper `sendEmail({ to, subject, react?, html? })` avec retry + log Logtail
   - Templates React (`@react-email/components`) dans `emails/`
   - Templates de base : `magic-link.tsx`, `welcome.tsx`, `digest-week.tsx` (story 5.5 finalisera digest)
3. **AC-3** **Plausible** :
   - Compte créé, site `nimes-sud.catholique.fr` ajouté
   - Plausible cookie-less (pas de cookie banner nécessaire — confirmé)
   - Goals/funnels créés : `Inscription`, `Connexion`, `Inscription événement`, `Don clicked`, `Newsletter opt-in`
   - Script intégré via `<Script>` Next.js dans le root layout (mode `defer`)
   - Helper `lib/analytics/plausible.ts` avec `trackEvent(name, props)` (Server Action ou client)
4. **AC-4** **VAPID keys** :
   - Générées via `pnpm dlx web-push generate-vapid-keys` (one-shot)
   - Stockées dans secrets : `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (ex. `mailto:contact@nimes-sud.catholique.fr`)
   - Helper `lib/push/vapid.ts` qui re-export les clés (avec validation Zod)
5. **AC-5** **Logtail (Better Stack)** :
   - Compte créé sur Better Stack (ex Logtail), source créée
   - Token API → `LOGTAIL_TOKEN`
   - Helper `lib/logger.ts` :
     - `import pino from 'pino'`
     - Transport Logtail via `@logtail/pino`
     - Levels : `trace, debug, info, warn, error, fatal`
     - Format : JSON structuré avec `requestId`, `userId?`, `paroisse?`
     - En dev : pretty-print console (pas de Logtail)
     - En prod : envoi Logtail + console.error pour les `error`/`fatal`
6. **AC-6** **Request ID** : middleware Next.js qui génère un `requestId` (UUID v4) en `x-request-id` header, propagé au logger et aux logs Cloudflare.
7. **AC-7** Helper `lib/logger.ts` exposé :
   - `getLogger(context: { requestId, userId?, paroisse?, route? })` → instance scoped
   - Utilisable depuis Server Components, Route handlers, Server Actions, Payload hooks
8. **AC-8** **Variables d'environnement** ajoutées à `.env.example` + GitHub secrets + Cloudflare Pages env :
   ```
   RESEND_API_KEY=
   RESEND_FROM_EMAIL=noreply@nimes-sud.catholique.fr
   RESEND_REPLY_TO=contact@nimes-sud.catholique.fr
   PLAUSIBLE_DOMAIN=nimes-sud.catholique.fr
   PLAUSIBLE_API_HOST=https://plausible.io
   VAPID_PUBLIC_KEY=
   VAPID_PRIVATE_KEY=
   VAPID_SUBJECT=mailto:contact@nimes-sud.catholique.fr
   LOGTAIL_TOKEN=
   LOGTAIL_HOST=https://in.logs.betterstack.com
   ```
9. **AC-9** **Validation Zod** : étendre `lib/env.ts` avec ces nouvelles vars (toutes optional en dev mais requis en prod via guard `process.env.NODE_ENV === 'production'`).
10. **AC-10** **Test e-mail** : route `/api/dev/test-email` (NODE_ENV dev only) qui envoie un email de test via Resend.
11. **AC-11** **Test push** : route `/api/dev/test-push` (NODE_ENV dev only) qui envoie une push notification de test à un user (story 5.x sera fonctionnelle, ici juste validation des VAPID keys).
12. **AC-12** Documentation `docs/runbooks/services-externes.md` : compte par compte, ce qu'il faut configurer, où trouver les credentials, comment troubleshoot.
13. **AC-13** **DNS records** documentés pour le domaine prod (à appliquer en story 9.6 quand le domaine sera actif) :
    - `mail.nimes-sud.catholique.fr` MX, TXT (SPF), DKIM
    - `nimes-sud.catholique.fr` CNAME → Cloudflare Pages

## Tasks / Subtasks

- [x] **Task 1 — Resend setup** (AC: #1, #2)
  - [x] 1.1 Créer compte Resend (free tier 3000 emails/mois) — MANUEL (Samy)
  - [x] 1.2 Ajouter domaine — comme le domaine prod n'est pas accessible, utiliser le domaine `pages.dev` en attendant OU configurer sur sous-domaine `mail.nimes-sud.catholique.fr` (à coordonner avec Samy/diocèse pour DNS) — MANUEL (Samy + DNS records documentés)
  - [x] 1.3 Vérifier DKIM, SPF, DMARC — MANUEL (Samy)
  - [x] 1.4 Créer API key — MANUEL (Samy)
  - [x] 1.5 `pnpm add resend @react-email/components`
  - [x] 1.6 Créer `lib/email/resend.ts`
  - [x] 1.7 Créer 3 templates React Email (`emails/magic-link.tsx`, `welcome.tsx`, `digest-week.tsx` placeholder)
  - [x] 1.8 Test email manuel — via `/api/dev/test-email` (Samy)

- [x] **Task 2 — Plausible setup** (AC: #3)
  - [x] 2.1 Créer compte Plausible (free tier 30 jours OU self-hosted Plausible Community Edition gratuit sur Fly.io) — MANUEL (Samy)
  - [x] 2.2 Ajouter site — MANUEL (Samy)
  - [x] 2.3 Définir 5 goals — MANUEL (Samy)
  - [x] 2.4 Intégrer script via `<Script src="https://plausible.io/js/script.js" data-domain="..." />` dans `app/(frontend)/layout.tsx`
  - [x] 2.5 Créer `lib/analytics/plausible.ts` avec `trackEvent`

- [x] **Task 3 — VAPID keys** (AC: #4)
  - [x] 3.1 `pnpm dlx web-push generate-vapid-keys`
  - [x] 3.2 Sauvegarder dans password manager — MANUEL (Samy — clés affichées lors du run)
  - [x] 3.3 Ajouter dans secrets GitHub + Cloudflare Pages — MANUEL (Samy)
  - [x] 3.4 Créer `lib/push/vapid.ts`

- [x] **Task 4 — Logtail / Better Stack** (AC: #5, #6, #7)
  - [x] 4.1 Créer compte Better Stack (Logtail) — MANUEL (Samy)
  - [x] 4.2 Source "paroisse-nimes-sud-prod" + "paroisse-nimes-sud-staging" — MANUEL (Samy)
  - [x] 4.3 `pnpm add pino @logtail/pino @logtail/node`
  - [x] 4.4 `pnpm add -D pino-pretty`
  - [x] 4.5 Créer `lib/logger.ts`
  - [x] 4.6 Middleware Next.js : générer requestId, propagé en `x-request-id` header
  - [x] 4.7 Tester : log d'une route → vérifier dans dashboard Logtail — MANUEL (Samy après config LOGTAIL_TOKEN)

- [x] **Task 5 — Env vars + validation** (AC: #8, #9)
  - [x] 5.1 Étendre `lib/env.ts` schéma Zod
  - [x] 5.2 Mettre à jour `.env.example`
  - [x] 5.3 Ajouter dans CI secrets + Cloudflare Pages env vars — MANUEL (Samy, cf. runbook)

- [x] **Task 6 — Test routes** (AC: #10, #11)
  - [x] 6.1 Créer `app/api/dev/test-email/route.ts` (guarde NODE_ENV !== 'production')
  - [x] 6.2 Créer `app/api/dev/test-push/route.ts` (idem)

- [x] **Task 7 — Documentation** (AC: #12, #13)
  - [x] 7.1 `docs/runbooks/services-externes.md`
  - [x] 7.2 `docs/runbooks/dns-records.md`

## Dev Notes

### Resend vs autres email providers

- **Resend** : moderne, dev-friendly, free tier 3000 emails/mois, React Email natif
- Alternative : SendGrid (free tier 100/jour), Mailgun (free tier 5k/mois 3 mois)
- **Choix** : Resend pour cohérence avec stack moderne + React Email

### Plausible auto-hébergé vs cloud

- Cloud : 9$/mois (10k pageviews) ou free 30j puis payant
- Self-hosted : gratuit, mais maintenance, ~5$/mois Fly.io
- Pour cette story : commencer sur le cloud en trial 30j ; basculer self-hosted en story 9.x si budget contraint
- **Note Samy** : confirmer le choix budget avant prod (cette story prépare les deux options)

### React Email

`@react-email/components` permet de coder les emails comme du JSX :
```tsx
import { Html, Body, Container, Heading, Text } from '@react-email/components'
export const MagicLink = ({ url }) => (
  <Html>
    <Body style={{ background: '#181C19' }}>
      <Container>
        <Heading>Connexion</Heading>
        <Text>Cliquez : <a href={url}>Se connecter</a></Text>
      </Container>
    </Body>
  </Html>
)
```

Resend prend un composant React et le rend en HTML compatible Outlook/Gmail.

### AsyncLocalStorage pour requestId

```ts
import { AsyncLocalStorage } from 'async_hooks'
export const loggerContext = new AsyncLocalStorage<{ requestId: string, userId?: string }>()

// middleware
const requestId = crypto.randomUUID()
loggerContext.run({ requestId }, () => next())

// logger.ts
const ctx = loggerContext.getStore()
return baseLogger.child(ctx)
```

**Limitation Cloudflare Workers** : AsyncLocalStorage est supporté avec `nodejs_compat` flag.

### Pourquoi pino et pas console.log

- Format JSON structuré (Logtail parse)
- Levels (filtrable)
- Performant (~5x plus rapide que winston)
- Transports modulaires

### Pièges à éviter

- ❌ Ne **PAS** envoyer d'emails depuis le domaine principal du diocèse sans coord avec Hybride Conseil (risque conflict SPF/DKIM)
- ❌ Ne **PAS** stocker les VAPID private keys dans le repo
- ❌ Ne **PAS** logger des données sensibles (mots de passe, tokens, emails complets sans masking)
- ❌ Ne **PAS** appeler Logtail depuis un Client Component
- ❌ Ne **PAS** activer Plausible en dev (pollue les stats)

### Sécurité logs

- Masking automatique : ajouter une fonction `redact` qui masque les emails (`a***@b.com`), tokens (`***`), etc. dans les logs.
- Pino propose `redact` natif via paths.

### Project Structure Notes

```
lib/
  email/
    resend.ts
  analytics/
    plausible.ts
  push/
    vapid.ts
  logger.ts
  env.ts                # étendu
emails/
  magic-link.tsx
  welcome.tsx
  digest-week.tsx       # placeholder
app/api/dev/
  test-email/route.ts
  test-push/route.ts
docs/runbooks/
  services-externes.md
  dns-records.md
```

### References

- Resend : https://resend.com/docs/send-with-nodejs
- React Email : https://react.email/
- Plausible : https://plausible.io/docs
- Web Push VAPID : https://www.npmjs.com/package/web-push
- Pino : https://getpino.io/
- Better Stack : https://betterstack.com/docs/logs/start/

### Library/Framework Requirements

- `resend@^4.x`
- `@react-email/components@^0.0.x`
- `pino@^9.x`
- `@logtail/pino@^0.5.x`
- `web-push@^3.6` (CLI dev-only via dlx)

### Testing Requirements

- Test E2E manuel : email reçu, push fonctionne (story 5.x), log apparaît dans Logtail dashboard

## Dev Agent Record

### Agent Model Used
claude-sonnet-4-6

### Debug Log References
- Erreur TS `reply_to` → corrigé en `replyTo` (Resend v6 API)
- Erreur TS symbol-to-string dans `vapid.ts` → `String(i.path[0])`
- Lint `require-await` sur `test-push/route.ts` → retiré `async` (pas d'await)
- Lint `consistent-type-definitions` → `type` → `interface` dans templates + logger
- Lint `no-non-null-assertion` dans `resend.ts` → le type discriminant Resend garantit `data` non-null si `!error`

### Completion Notes List
- Dépendances installées : `resend@6.12.3`, `@react-email/components@1.0.12`, `pino@10.3.1`, `@logtail/pino@0.5.8`, `@logtail/node@0.5.8`, `pino-pretty@13.1.3` (dev)
- Clés VAPID générées (one-shot) et affichées dans la console — Samy doit les sauvegarder
- Tasks 1.1-1.4, 2.1-2.3, 3.2-3.3, 4.1-4.2, 4.7, 5.3 sont des opérations manuelles (comptes externes, DNS, secrets CI) documentées dans les runbooks
- Script Plausible conditionnel : activé seulement si `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` est défini → jamais en dev
- Logger : pino-pretty en dev, Logtail en prod uniquement si `LOGTAIL_TOKEN` est présent
- requestId généré dans le middleware via `crypto.randomUUID()` et propagé en `x-request-id`
- Note : AsyncLocalStorage non implémenté (incompatible Cloudflare Edge sans `nodejs_compat`) — le requestId est propagé via header HTTP ; le `getLogger()` accepte un contexte explicite

### File List
- `lib/email/resend.ts` — nouveau
- `lib/analytics/plausible.ts` — nouveau
- `lib/push/vapid.ts` — nouveau
- `lib/logger.ts` — nouveau
- `lib/env.ts` — modifié (ajout 9 variables)
- `emails/magic-link.tsx` — nouveau
- `emails/welcome.tsx` — nouveau
- `emails/digest-week.tsx` — nouveau
- `app/(frontend)/layout.tsx` — modifié (import Script, intégration Plausible)
- `app/api/dev/test-email/route.ts` — nouveau
- `app/api/dev/test-push/route.ts` — nouveau
- `middleware.ts` — modifié (requestId generation + x-request-id header)
- `.env.example` — modifié (ajout section services externes)
- `docs/runbooks/services-externes.md` — nouveau
- `docs/runbooks/dns-records.md` — nouveau
- `package.json` — modifié (nouvelles dépendances)
- `pnpm-lock.yaml` — modifié

### Change Log
- 2026-05-07 : Story 1.14 implémentée — provisioning Resend + Plausible + VAPID + Logtail, helpers lib/, templates React Email, middleware requestId, routes dev/test, runbooks

## Review Findings

### Code Review — 2026-05-07

- [x] [Review][Patch] P1 — requestId généré depuis header client (security) [middleware.ts:27] — corrigé
- [x] [Review][Patch] P2 — process.env.* direct bypass getEnv() dans layout (CLAUDE.md) [app/(frontend)/layout.tsx:63] — corrigé
- [x] [Review][Patch] P3 — process.env.SEED_ADMIN_EMAIL bypass getEnv() [app/api/dev/test-email/route.ts:14] — corrigé
- [x] [Review][Patch] P4 — sendEmail() sans retry ni log Logtail (AC-2) [lib/email/resend.ts] — corrigé
- [x] [Review][Patch] P5 — data.id déréférencé sans null guard [lib/email/resend.ts:57] — corrigé
- [x] [Review][Patch] P6 — logger pino transport (worker_threads) crash CF Workers [lib/logger.ts] — corrigé
- [x] [Review][Patch] P7 — pas de guard prod pour vars requises (AC-9) [lib/env.ts] — corrigé
- [x] [Review][Patch] P8 — LOGTAIL_TOKEN commenté dans .env.example (AC-8) — corrigé
- [x] [Review][Defer] D1 — redirect loop /admin/login dans middleware [middleware.ts:33] — deferred, pré-existant avant 1.14
- [x] [Review][Defer] D2 — SUPABASE_URL invisible au browser [lib/supabase/client.ts] — deferred, pré-existant
- [x] [Review][Defer] D3 — updateSession non protégé contre panne Supabase [lib/supabase/middleware.ts] — deferred, pré-existant
- [x] [Review][Defer] D4 — media queries iOS incorrectes (pixels physiques vs CSS px) [lib/pwa/apple-splash-screens.ts] — deferred, story 1.12
- [x] [Review][Defer] D5 — race condition UpdateBanner + double bannière top-0 [components/pwa/] — deferred, story 1.12
- [x] [Review][Defer] D6 — push non-JSON crash silencieux sans try/catch [app/sw.ts] — deferred, story 1.12
- [x] [Review][Defer] D7 — redact pino paths insuffisants pour objets profonds [lib/logger.ts] — deferred, améliorer story 5.x
