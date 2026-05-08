# Story 1.20 : Provisioning manuel & validation opérationnelle — Appendice Epic 1

Status: ready-for-dev

## Story

En tant que **Project Lead (Samy)**,
je veux **un récapitulatif consolidé de toutes les actions manuelles encore à effectuer pour clore l'Epic 1 au niveau opérationnel**,
afin que **l'environnement de preview soit pleinement fonctionnel (auth, uploads, CI/CD, données réelles) avant de démarrer l'Epic 2**.

> **Note :** Cette story ne contient pas de code à écrire. Toutes les tâches sont des actions dashboard, configuration de services tiers, ou validation manuelle. Owner unique : **Samy**.

---

## Acceptance Criteria

1. **AC-1** Supabase Auth configuré : Magic Link fonctionnel, Google OAuth actif, templates email FR en place, URL redirects corrects.
2. **AC-2** Supabase Storage provisionné : bucket `medias` public créé, policies correctes, CORS configuré, S3 keys dans `.env`.
3. **AC-3** GitHub Secrets configurés : tous les secrets du repo correspondent aux services réels provisionnés.
4. **AC-4** Cloudflare Pages configuré : projet créé, env vars de preview et de production en place.
5. **AC-5** Premier déploiement preview validé : URL fonctionnelle, smoke test manuel passé sur Chrome + Safari iOS.
6. **AC-6** Lighthouse mobile ≥ 80 Performance, ≥ 90 Accessibility, ≥ 90 Best Practices, PWA Installability OK.
7. **AC-7** Services tiers testés end-to-end : email Resend reçu, push VAPID délivré, logs visibles dans Logtail.
8. **AC-8** Données paroisses validées : GPS vérifiés, adresses/téléphones/emails saisis dans l'admin Payload.
9. **AC-9** Users de test créés dans l'admin Payload + Supabase.
10. **AC-10** Stories 1-18 et 1-19 marquées `done` dans `sprint-status.yaml`. Epic 1 marqué `done`.

---

## Tasks / Subtasks

---

### Bloc A — Supabase Auth Dashboard
*(prérequis : bloqueur de login utilisateur final — doit être fait avant tout test E2E réel)*

- [ ] **A.1 — Activer le signup par email**
  - Dashboard → Authentication → Sign In / Sign Up
  - Enable email signup : ON
  - Confirm email : ON (Magic Link ne nécessite pas de mot de passe)

- [ ] **A.2 — Activer Magic Link**
  - Dashboard → Authentication → Providers → Email
  - Enable Email provider : ON
  - Disable password-based login : ON (Magic Link uniquement)

- [ ] **A.3 — Configurer Google OAuth**
  - Aller sur [Google Cloud Console](https://console.cloud.google.com) → APIs & Services → Credentials
  - Créer un OAuth 2.0 Client ID (type : Web application)
  - Authorized redirect URI : `https://pwkguejpxaiilzdajlkk.supabase.co/auth/v1/callback`
  - Copier Client ID et Client Secret
  - Dashboard Supabase → Authentication → Providers → Google
  - Coller Client ID + Client Secret → Enable Google : ON

- [ ] **A.4 — Configurer les URL de redirect**
  - Dashboard → Authentication → URL Configuration
  - Site URL : `http://localhost:3000` (dev), puis `https://nimes-sud.catholique.fr` (prod)
  - Additional Redirect URLs (une par ligne) :
    ```
    http://localhost:3000/auth/callback
    http://localhost:3000/auth/callback?next=*
    https://*.pages.dev/auth/callback
    https://*.pages.dev/auth/callback?next=*
    https://nimes-sud.catholique.fr/auth/callback
    https://nimes-sud.catholique.fr/auth/callback?next=*
    ```

- [ ] **A.5 — Configurer les templates email en français**
  - Dashboard → Authentication → Email Templates
  - **Magic Link** : sujet `Votre lien de connexion — Paroisses Nîmes Sud-Ouest`, corps sobre Aura
  - **Confirm signup** : sujet `Confirmez votre inscription`
  - **Change Email** : sujet `Confirmez votre nouvelle adresse email`
  - **Reset Password** : sujet `Réinitialisez votre mot de passe` (pour les admins Payload uniquement)

- [ ] **A.6 — Valider le bridge auth ↔ Payload**
  - Lancer `pnpm dev`
  - Visiter `/admin-login` → saisir une adresse email → vérifier réception du Magic Link
  - Cliquer le lien → vérifier callback `/auth/callback` → redirection vers `/admin`
  - Vérifier dans le dashboard Supabase → Auth → Users : l'utilisateur est créé
  - Vérifier dans l'admin Payload → Utilisateurs : l'utilisateur est synchronisé (bridge trigger)
  - **Critère d'acceptation AC-1 : validé ✅**

- [ ] **A.7 — Valider Google OAuth**
  - Visiter `/connexion` → cliquer "Continuer avec Google"
  - Sélectionner un compte Google de test
  - Vérifier redirection vers `/onboarding`
  - Vérifier création user dans Supabase + Payload

---

### Bloc B — Supabase Storage Dashboard
*(prérequis : bloqueur des uploads médias via admin Payload)*

- [ ] **B.1 — Créer le bucket `medias`**
  - Dashboard → Storage → New bucket
  - Name : `medias`
  - Public bucket : **ON** (lecture CDN publique sans auth)
  - File size limit : 20 MB (cohérent avec la collection Medias)
  - Allowed MIME types : `image/*, audio/*, application/pdf, image/svg+xml`

- [ ] **B.2 — Configurer les policies RLS**
  - Dashboard → Storage → Policies → bucket `medias`
  - Policy `INSERT` : `(auth.role() = 'service_role')` — Payload utilise les S3 keys
  - Policy `UPDATE` : `(auth.role() = 'service_role')`
  - Policy `DELETE` : `(auth.role() = 'service_role')`
  - Policy `SELECT` : `true` (lecture publique, CDN)

- [ ] **B.3 — Configurer CORS**
  - Dashboard → Storage → Configuration → CORS
  - Ajouter les origines :
    ```
    http://localhost:3000
    https://*.pages.dev
    https://nimes-sud.catholique.fr
    ```
  - Méthodes autorisées : `GET, HEAD, PUT, POST, DELETE`
  - Headers autorisés : `*`
  - Headers exposés : `Content-Range, Content-Length, Accept-Ranges` (pour les Range requests audio HTML5)
  - Max age : `3600`

- [ ] **B.4 — Générer les S3 Access Keys**
  - Dashboard → Project Settings → Storage → S3 Access Keys
  - Cliquer "New access key" → label `payload-medias-dev`
  - Copier `Access Key ID` et `Secret Access Key`
  - Ajouter dans `.env.local` :
    ```
    SUPABASE_STORAGE_ENDPOINT=https://pwkguejpxaiilzdajlkk.supabase.co/storage/v1/s3
    S3_ACCESS_KEY_ID=<copier ici>
    S3_SECRET_ACCESS_KEY=<copier ici>
    S3_BUCKET_MEDIAS=medias
    S3_REGION=eu-west-3
    ```

- [ ] **B.5 — Valider un upload via admin Payload**
  - Lancer `pnpm dev`
  - Admin Payload → Medias → Create
  - Uploader une image test (< 2 Mo)
  - Vérifier : 5 sizes générées (thumbnail, card, feature, hero, og)
  - Vérifier : URL CDN publique accessible dans le navigateur
  - **Critère d'acceptation AC-2 : validé ✅**

---

### Bloc C — GitHub Secrets Repository
*(prérequis : pipelines CI/CD fonctionnels avec les vraies credentials)*

- [ ] **C.1 — Configurer les secrets GitHub**
  - GitHub → repo → Settings → Secrets and variables → Actions → New repository secret
  - Secrets à créer (valeurs issues des services provisionnés) :

  | Secret | Source |
  |--------|--------|
  | `CLOUDFLARE_API_TOKEN` | Cloudflare → My Profile → API Tokens → Edit Cloudflare Pages |
  | `CLOUDFLARE_ACCOUNT_ID` | Cloudflare → Dashboard → Account ID (barre latérale) |
  | `DATABASE_URL` | Supabase → Project Settings → Database → Connection pooler (Transaction, port 6543) |
  | `DATABASE_URL_MIGRATE` | Supabase → Project Settings → Database → Session pooler (port 5432) |
  | `PAYLOAD_SECRET` | Générer via `openssl rand -base64 32` |
  | `SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
  | `SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API → anon public |
  | `SUPABASE_SECRET_KEY` | Supabase → Project Settings → API → service_role |
  | `S3_ACCESS_KEY_ID` | Issu de B.4 |
  | `S3_SECRET_ACCESS_KEY` | Issu de B.4 |
  | `RESEND_API_KEY` | Resend → API Keys |
  | `VAPID_PUBLIC_KEY` | Déjà généré (story 1.14) — copier depuis `.env.local` |
  | `VAPID_PRIVATE_KEY` | Déjà généré (story 1.14) — copier depuis `.env.local` |
  | `LOGTAIL_TOKEN` | Better Stack → Sources → Token |

---

### Bloc D — Cloudflare Pages Configuration
*(prérequis : preview deploy fonctionnel)*

- [ ] **D.1 — Créer le projet Cloudflare Pages**
  - Cloudflare Dashboard → Pages → Create a project → Connect to Git
  - Sélectionner le repo GitHub `DIOCESE_NIMES_SO_PLATEFORME`
  - Branch de production : `main`
  - Build command : `pnpm build:cf`
  - Build output directory : `.vercel/output/static` (adapter next-on-pages)
  - Framework preset : Next.js

- [ ] **D.2 — Configurer les variables d'environnement Cloudflare Pages**
  - Pages → projet → Settings → Environment variables
  - Ajouter pour l'environnement **Preview** :
    ```
    NODE_ENV=production
    DATABASE_URL=<Transaction pooler port 6543>
    PAYLOAD_SECRET=<même valeur que GitHub secret>
    NEXT_PUBLIC_SUPABASE_URL=<Project URL>
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<anon public>
    SUPABASE_SECRET_KEY=<service_role>
    S3_ACCESS_KEY_ID=<issu B.4>
    S3_SECRET_ACCESS_KEY=<issu B.4>
    S3_BUCKET_MEDIAS=medias
    S3_REGION=eu-west-3
    SUPABASE_STORAGE_ENDPOINT=https://pwkguejpxaiilzdajlkk.supabase.co/storage/v1/s3
    RESEND_API_KEY=<issu Resend>
    VAPID_PUBLIC_KEY=<issu 1.14>
    VAPID_PRIVATE_KEY=<issu 1.14>
    VAPID_SUBJECT=mailto:contact@nimes-sud.catholique.fr
    LOGTAIL_TOKEN=<issu Better Stack>
    PLAUSIBLE_DOMAIN=nimes-sud.catholique.fr
    ```
  - Ajouter la variable `nodejs_compat` dans wrangler.toml si pas déjà fait (compatibility flag)

- [ ] **D.3 — Configurer l'approval gate Production**
  - GitHub → Settings → Environments → Créer environment `production`
  - Required reviewers : Samy
  - Deployment branches : `main` uniquement

---

### Bloc E — Premier déploiement preview et validation
*(prérequis : blocs A, B, C, D complétés)*

- [ ] **E.1 — Déclencher le premier vrai preview deploy**
  - Pousser un commit sur une branche (ou directement sur `main`)
  - Vérifier que `ci.yml` passe (lint + typecheck + tests + build)
  - Vérifier que `preview.yml` se déclenche et déploie
  - Copier l'URL preview générée (`https://<sha>.paroisse-nimes-sud-ouest.pages.dev`)

- [ ] **E.2 — Smoke test manuel sur l'URL preview**
  - Chrome desktop : ouvrir l'URL → navbar visible, 5 onglets naviguent sans freeze
  - Tester Magic Link : saisir un email → vérifier réception → cliquer → onboarding
  - Tester `/admin` avec super-admin : dashboard Payload accessible
  - `curl <url>/api/health` → `{ db: { ok: true }, payload: 'ok' }`

- [ ] **E.3 — Smoke test mobile**
  - Safari iOS (iPhone réel ou BrowserStack) : ouvrir l'URL preview
  - Vérifier : navbar Liquid Glass ou fallback CSS affiché
  - Vérifier : invitation "Ajouter à l'écran d'accueil" PWA apparaît
  - Android Chrome : même vérification

- [ ] **E.4 — Audit Lighthouse mobile**
  - Chrome DevTools → Lighthouse → Mode : Navigation, Device : Mobile
  - Cibler l'URL preview
  - Objectifs Epic 1 (definitifs en story 9.2) :
    - Performance ≥ 80
    - Accessibility ≥ 90
    - Best Practices ≥ 90
    - PWA Installability : Pass
    - SEO ≥ 80
  - Capturer un screenshot des scores et le mentionner dans la story 1.18

- [ ] **E.5 — Marquer 1-18 et 1-19 comme done**
  - Ouvrir `_bmad-output/implementation-artifacts/1-18-smoke-e2e-first-preview-deploy.md` → `Status: done`
  - Ouvrir `_bmad-output/implementation-artifacts/1-19-documentation-readme-env-onboarding.md` → `Status: done`
  - Mettre à jour `sprint-status.yaml` :
    - `1-18-smoke-e2e-first-preview-deploy: done`
    - `1-19-documentation-readme-env-onboarding: done`
    - `epic-1: done`

---

### Bloc F — Validation des services tiers
*(peut être fait en parallèle des blocs précédents après provisioning)*

- [ ] **F.1 — Tester Resend end-to-end**
  - Lancer `pnpm dev`
  - Visiter `http://localhost:3000/api/dev/test-email` (route dev-only)
  - Vérifier réception de l'email de test dans la boîte mail
  - Vérifier que le design (React Email template) est correct

- [ ] **F.2 — Tester Web Push end-to-end**
  - Visiter `http://localhost:3000/api/dev/test-push`
  - Vérifier réception de la notification push dans le navigateur
  - Confirme que les clés VAPID sont correctes et que le SW est bien enregistré

- [ ] **F.3 — Vérifier les logs dans Logtail (Better Stack)**
  - Générer quelques requêtes (navigation, connexion)
  - Ouvrir Better Stack → Sources → sélectionner la source projet
  - Vérifier que les logs structurés arrivent avec `requestId`, niveau, timestamp
  - Vérifier le format JSON et que le `requestId` est propagé

- [ ] **F.4 — Vérifier Plausible**
  - Ouvrir l'URL preview dans le navigateur
  - Ouvrir le dashboard Plausible → sélectionner le site
  - Vérifier qu'une pageview est comptée (peut prendre quelques minutes)

---

### Bloc G — Données paroisses et users de test

- [ ] **G.1 — Raffiner les GPS des 5 paroisses**
  - Ouvrir `docs/runbooks/` ou l'admin Payload → Paroisses
  - Pour chaque paroisse, vérifier les coordonnées GPS via Google Maps ou messes.info :
    - Bethléem : chercher "Église Bethléem Nîmes"
    - Notre-Dame des Enfants : chercher "Église Notre-Dame des Enfants Nîmes"
    - Caissargues : chercher "Église Caissargues"
    - Saint-Pierre : chercher "Église Saint-Pierre Nîmes"
    - Saint-Césaire : chercher "Église Saint-Césaire Nîmes"
  - Mettre à jour `lat` et `lng` dans l'admin Payload pour chaque paroisse

- [ ] **G.2 — Compléter les données de contact des paroisses**
  - Dans l'admin Payload → Paroisses, pour chaque paroisse :
    - Adresse postale complète
    - Téléphone (si disponible)
    - Email de contact (si disponible)
  - Source : site nimes-catholique.fr ou les pôles paroissiaux directement

- [ ] **G.3 — Créer les users de test**
  - Admin Payload → Utilisateurs → Create pour chaque :
    - **pretre-test@nimes-sud.catholique.fr** — role : `pretre`, paroissesContrib : toutes
    - **contributeur-nde@nimes-sud.catholique.fr** — role : `contributeur`, paroissesContrib : `notre-dame-des-enfants`
    - **moderateur-test@nimes-sud.catholique.fr** — role : `moderateur`
  - Puis dans Supabase Dashboard → Auth → Users → Invite user (pour créer le compte auth correspondant)
  - Vérifier que le bridge sync crée bien l'entrée Payload depuis l'entrée auth

---

### Bloc H — Génération importmap Payload

- [ ] **H.1 — Régénérer l'importmap Payload**
  - Une fois le bucket Supabase Storage provisionné et les collections finalisées :
    ```bash
    pnpm payload:generate:importmap
    ```
  - Vérifier que `app/(payload)/admin/importMap.js` n'est plus un placeholder vide
  - Committer si modifié

---

## Checklist de clôture de l'Epic 1

```
[ ] A — Supabase Auth configuré et testé end-to-end
[ ] B — Supabase Storage provisionné et uploads validés
[ ] C — GitHub Secrets tous configurés
[ ] D — Cloudflare Pages créé et env vars en place
[ ] E — Preview deploy validé, Lighthouse ≥ 80 mobile
[ ] F — Resend, Push, Logtail, Plausible tous testés
[ ] G — GPS paroisses vérifiés, users de test créés
[ ] H — importmap Payload régénéré
[ ] sprint-status.yaml : 1-18 → done, 1-19 → done, epic-1 → done
[ ] sprint-status.yaml : 1-20 → done
```

---

## Dev Notes

Cette story est un appendice de l'Epic 1 — elle ne contient aucun développement. Toutes les tâches sont des actions d'opérations, de configuration dashboard, ou de validation manuelle. Elles ont été identifiées et reportées au fil des stories 1.3 à 1.18 et consolidées ici lors de la rétrospective Epic 1 (2026-05-08).

Référence : `_bmad-output/implementation-artifacts/epic-1-retro-2026-05-08.md`
