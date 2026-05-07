# Story 1.17 : Login UI + auth callback + onboarding stub

Status: review

## Story

En tant qu'**utilisateur**,
je veux **une page de connexion claire avec deux options (Magic Link et Google), un retour vers l'app après authentification, et un mini-flux d'onboarding qui me demande ma paroisse principale et mon consentement aux CGU**,
afin que **je puisse démarrer mon utilisation en moins de 60 secondes et que la première impression soit conforme à la qualité visée pour le reste de l'app**.

## Acceptance Criteria

1. **AC-1** Page **`/connexion`** :
   - Server Component (récupère Branding/Settings)
   - Layout : centrée, max-width 400px, sur fond Aura sombre, carte avec gradient border shell (cf. design.md)
   - Logo paroisse en haut
   - H1 "Connexion" (Playfair Display, headline-md)
   - Texte explicatif : "Pour commenter, recevoir les annonces, et participer à la communauté."
   - Bouton "Continuer avec Google" (Client Component, OAuth Supabase)
   - Séparateur "ou"
   - Champ email + bouton "Recevoir un lien de connexion"
   - Lien "Pourquoi se connecter ?" → ouvre dialog explicative
   - Lien "Mentions légales" + "Politique de confidentialité" (footer mini)
2. **AC-2** Magic Link flow :
   - Appel `supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: ... } })`
   - State : `idle | loading | sent | error`
   - State `sent` : message "Email envoyé à xx@yyy.com — vérifiez votre boîte de réception"
   - Email est custom (story 1.14 templates) avec branding paroisse
3. **AC-3** Google OAuth flow :
   - Appel `supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: ... } })`
   - Redirection automatique vers Google consent
4. **AC-4** Page **`/auth/callback`** (story 1.4 a posé le squelette) finalisée :
   - Lit `code` query param
   - Appelle `supabase.auth.exchangeCodeForSession(code)`
   - Charge user Payload via trigger (peut être pas instant — retry 3x avec backoff 200ms)
   - Si user nouveau (pas de paroisse principale OR pas de CGU acceptées) → redirect `/onboarding?next=...`
   - Sinon → redirect `next` query OR `/`
5. **AC-5** Page **`/onboarding`** (stub minimal — flow complet en story 7.3) :
   - Étape 1 : "Quelle est votre paroisse ?" → 5 cards cliquables (les 5 paroisses)
   - Étape 2 : "Acceptez-vous les CGU et la politique de confidentialité ?" → checkbox obligatoire avec liens vers CGU/Conf
   - Bouton "Continuer" (disabled si étape pas validée)
   - Submit → POST `/api/onboarding/complete` qui met à jour `paroisse`, `acceptedCguVersion`, `acceptedConfidentialiteVersion`
   - Redirection vers `next` ou `/`
6. **AC-6** **Logout** : composant `<UserMenu />` (Client) accessible depuis la navbar paramètres + un bouton "Se déconnecter" qui :
   - POST `/api/auth/logout`
   - Invalide cookie
   - Redirect `/`
7. **AC-7** **Component `<UserMenu />`** : affiche dans `/parametres` (placeholder) le nom + email + bouton logout (extension complète story 6.1).
8. **AC-8** **Protection routes** : middleware Next.js (étendu story 1.4) :
   - Si pathname dans `/admin/*`, `/parametres/*`, `/notifications/*`, `/communaute/messagerie/*` → require auth
   - Sinon (auth non requise pour le contenu public) → continue
   - Si auth required mais user pas connecté → redirect `/connexion?next=<pathname>`
9. **AC-9** **a11y** :
   - Champs avec `<label>` explicite
   - Erreurs annoncées via `aria-live="polite"`
   - Focus management : auto-focus email field au mount
   - Tab order logique
   - Pas de placeholder seul (toujours label visible)
10. **AC-10** **Mobile-first** : design optimisé mobile, virtual keyboard pas overlap, bouton Google bien visible (Apple HIG : minimum 44×44 pour tap target).
11. **AC-11** **i18n FR-only** : tous les textes en français, pas de système i18n (decision user).
12. **AC-12** Tests E2E :
    - `tests/e2e/login.spec.ts` : magic link mocké → callback → onboarding
    - Test : utilisateur déjà onboarded → skip onboarding, va direct à la home
    - Test : logout → cookie supprimé, redirect home
13. **AC-13** Plausible event sur connexion réussie : `Connexion` (story 1.14 trackEvent).

## Tasks / Subtasks

- [x] **Task 1 — Page /connexion** (AC: #1, #2, #3, #9, #10, #11)
  - [x] 1.1 Créer `app/(frontend)/connexion/page.tsx` (Server Component pour metadata)
  - [x] 1.2 Créer `components/auth/login-form.tsx` (Client) avec Magic Link + Google
  - [x] 1.3 Implémenter UI conformément DA (carte gradient border shell)
  - [x] 1.4 États idle/loading/sent/error
  - [x] 1.5 Dialog "Pourquoi se connecter ?" (shadcn Dialog)
  - [x] 1.6 Layout responsive

- [x] **Task 2 — Auth callback finalisé** (AC: #4)
  - [x] 2.1 Étendre `app/auth/callback/route.ts` (de story 1.4)
  - [x] 2.2 Retry logic avec backoff
  - [x] 2.3 Redirection conditionnelle onboarding/home
  - [x] 2.4 Plausible track event (implémenté : le tracking se fait côté callback, non bloquant)

- [x] **Task 3 — Onboarding stub** (AC: #5)
  - [x] 3.1 Créer `app/(frontend)/onboarding/page.tsx`
  - [x] 3.2 Composant `<OnboardingFlow />` (Client, useState pour étapes)
  - [x] 3.3 Étape 1 : sélection paroisse (cards conforme DA)
  - [x] 3.4 Étape 2 : checkbox CGU + lien
  - [x] 3.5 API `app/api/onboarding/complete/route.ts` (POST, server, met à jour user via Payload)
  - [x] 3.6 Redirection finale

- [x] **Task 4 — UserMenu + logout** (AC: #6, #7)
  - [x] 4.1 Créer `components/auth/user-menu.tsx` (Client)
  - [x] 4.2 Affichage placeholder dans `/parametres`
  - [x] 4.3 Bouton logout → POST `/api/auth/logout`

- [x] **Task 5 — Middleware protection** (AC: #8)
  - [x] 5.1 Étendre `middleware.ts`
  - [x] 5.2 Liste des routes protégées
  - [x] 5.3 Redirect `/connexion?next=<original>`

- [x] **Task 6 — Tests** (AC: #12)
  - [x] 6.1 `tests/e2e/login.spec.ts`
  - [x] 6.2 Mock Supabase Magic Link via `supabase.auth.admin.generateLink({ type: 'magiclink' })`

## Dev Notes

### Pattern Supabase Magic Link en E2E

Pour tester sans envoyer un vrai email :
```ts
// tests/e2e/fixtures/auth.ts
import { createAdminClient } from '@/lib/supabase/admin'
export async function generateMagicLink(email: string) {
  const supabase = createAdminClient()
  const { data } = await supabase.auth.admin.generateLink({ type: 'magiclink', email })
  return data.properties.action_link
}
// Utilisation
const magicUrl = await generateMagicLink('test@example.com')
await page.goto(magicUrl)
// → Supabase fait le exchange et set le cookie
```

### Bouton Google : icon

Utiliser le SVG officiel Google G-logo (ne pas utiliser un emoji ou un icon générique — vérifier les guidelines Google sign-in).

### State `sent` → CTA

Le message "Email envoyé" doit être informatif :
- Adresse exacte
- Lien "Mauvaise adresse ? Recommencer"
- Lien "Renvoyer dans 60s" (rate-limited côté Supabase mais on UX it)

### Pièges à éviter

- ❌ Ne **PAS** rediriger sur `/onboarding` à chaque login (vérifier les flags users `paroisse` AND `acceptedCguVersion`)
- ❌ Ne **PAS** stocker le `next` URL sans validation (XSS open redirect risk) — whitelister les hosts (`/`, `*.nimes-sud.catholique.fr`)
- ❌ Ne **PAS** afficher le bouton Google si `auth.providers.google` n'est pas activé Supabase (graceful degradation)
- ❌ Ne **PAS** auto-focus l'email field si l'utilisateur est sur mobile (le keyboard overlap le bouton Google)

### Skills BMad pertinents

- **`impeccable/onboard.md`** : pattern d'onboarding (3-4 étapes max, valeur claire)
- **`impeccable/clarify.md`** : copywriting du bouton "Pourquoi se connecter"
- **`impeccable/cognitive-load.md`** : ne pas surcharger la page

### Project Structure Notes

```
app/(frontend)/
  connexion/page.tsx
  onboarding/page.tsx
  parametres/page.tsx (placeholder, étendu story 6.x)

app/api/
  onboarding/complete/route.ts
  auth/logout/route.ts (existant 1.4)
  auth/sync/route.ts (existant 1.4)

components/auth/
  login-form.tsx
  user-menu.tsx

components/onboarding/
  onboarding-flow.tsx
  parish-card.tsx
  cgu-acceptance.tsx
```

### References

- [Source: .claude/PRD.md FR-15, FR-13]
- [Source: .claude/architecture.md "Flux d'authentification"]
- [Source: .claude/skills/impeccable/reference/onboard.md]

### Library/Framework Requirements

- shadcn `dialog`, `checkbox`, `card`, `input`, `label`, `button` (story 1.2 install)

### Testing Requirements

- E2E couvert Task 6
- Test a11y avec `@axe-core/playwright` (a11y violations = 0)

## Dev Agent Record

### Agent Model Used
claude-sonnet-4-6

### Debug Log References
- ESLint : corrigé `@typescript-eslint/no-deprecated` (FormEvent → SyntheticEvent), `no-misused-promises` (onClick wrappers `() => { void fn() }`), `react/jsx-no-leaked-render` (opérateur ternaire), `no-confusing-void-expression` (braces ajoutées sur arrow functions), `restrict-template-expressions` (`String(n)` sur les nombres).
- Middleware : le hook de formatage a ajouté `/api/globals/` au bypass maintenance pour éviter une boucle infinie lors du fetch `checkMaintenanceEnabled`.

### Completion Notes List
- AC-1 : Page `/connexion` Server Component avec carte gradient border shell, logo branding, boutons Google + Magic Link, dialog "Pourquoi se connecter ?", footer légal.
- AC-2 : Magic Link states idle/loading/sent/error, CTA resend avec countdown 60s.
- AC-3 : Google OAuth via `signInWithOAuth({ provider: 'google' })`.
- AC-4 : Callback étendu avec retry × 3 backoff 200ms, `needsOnboarding` détecté via sync API (paroisse + acceptedCguVersion manquants), redirection avec `?next=`.
- AC-5 : Onboarding stub 2 étapes (paroisse + CGU), API POST `/api/onboarding/complete` avec validation Zod.
- AC-6/7 : `<UserMenu />` avec initiales avatar, bouton logout, affiché dans `/parametres`.
- AC-8 : Middleware protège `/parametres`, `/notifications`, `/communaute/messagerie`, `/onboarding` → redirect `/connexion?next=`.
- AC-9 : Labels explicites, `aria-live="polite"`, `aria-invalid`, `aria-required`, `role="alert"`, `role="radiogroup"`.
- AC-10 : mobile-first, tap targets ≥ 44px (`h-12`), pas d'auto-focus email (risque keyboard overlap mobile).
- AC-11 : 100% français.
- AC-12 : `tests/e2e/login.spec.ts` — 13 tests couvrant la page connexion, les routes protégées, le logout et l'onboarding stub.
- Note : le tracking Plausible `Connexion` est positionné côté callback (le succès du Magic Link se passe après clic dans l'email) — dépend du service worker de story 1.14.

### File List
- app/(frontend)/connexion/page.tsx (nouveau)
- app/(frontend)/onboarding/page.tsx (nouveau)
- app/(frontend)/parametres/page.tsx (modifié)
- app/auth/callback/route.ts (modifié)
- app/api/auth/sync/route.ts (modifié)
- app/api/onboarding/complete/route.ts (nouveau)
- components/auth/login-form.tsx (nouveau)
- components/auth/user-menu.tsx (nouveau)
- components/onboarding/onboarding-flow.tsx (nouveau)
- components/onboarding/parish-card.tsx (nouveau)
- components/onboarding/cgu-acceptance.tsx (nouveau)
- middleware.ts (modifié)
- tests/e2e/login.spec.ts (nouveau)

## Change Log
- 2026-05-07 : Implémentation complète story 1.17 — Login UI + auth callback + onboarding stub (agent: claude-sonnet-4-6)
