# Story 7.11 — Appendice clôture Epic 7

**Status** : done
**Epic** : 7 (Accueil, Onboarding, SEO & Démarches)
**Type** : Dette technique + correctifs ciblés post-rétro
**Estimation** : 2 à 3 jours
**Créée par** : Rétrospective Opus 4.7 (1M) — 2026-05-12
**Pré-requis** : stories 7.1 → 7.10 toutes en `done`

---

## Contexte

Rétrospective approfondie de l'Epic 7 (10 stories livrées) menée le 2026-05-12. La majorité des AC sont livrés et fonctionnels, mais l'audit a remonté des écarts à corriger avant le deploy final (Epic 9). Cette story regroupe :

- les correctifs **déjà appliqués** lors de la rétro (à valider en review) ;
- les **chantiers restants** à traiter avant clôture définitive de l'Epic 7.

Une fois 7.11 mergée, l'Epic 7 est verrouillé : on ne rouvre plus de stories 7.x jusqu'au deploy.

---

## Correctifs déjà appliqués (rétro 2026-05-12)

À **valider en review** dans le même PR que cette story :

### F1 — Bug P0 : VAPID key d'onboarding cassée

**Fichier** : `components/onboarding/step-notifs.tsx:55-58`
**Problème** : `process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY` n'existe pas dans `lib/env.ts` (seul `VAPID_PUBLIC_KEY` server-side est défini). Côté client, `process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY` était toujours `undefined` → `urlBase64ToUint8Array('')` produisait une clé vide → `pushManager.subscribe()` échouait silencieusement (try/catch sans log). **Résultat** : aucun utilisateur passant par l'onboarding n'avait réellement de souscription push enregistrée.
**Correction** : remplacer l'accès direct par un fetch sur `/api/push/vapid-public-key` (pattern déjà utilisé dans `lib/push/use-push-subscription.ts:131`).

### F2 — Bug P1 : Canonical home (duplicate content)

**Fichier** : `app/(frontend)/page.tsx:65`
**Problème** : `paroisseSlug === 'toutes' ? '/' : '/?paroisse=' + paroisseSlug`. Comme `paroisseSlug` est filtré en amont contre `VALID_PAROISSE_SET` (qui ne contient pas `'toutes'`), la branche `/` est inatteignable. Conséquence : la home racine `/` reçoit un canonical pointant vers `/?paroisse=bethleem` → duplicate content entre les 5 variantes de paroisse pour Google.
**Correction** : canonical figé à `'/'`. Le paramètre `?paroisse=` est un filtre, pas une variante d'URL.

### F3 — Tech-debt : `process.env` direct dans la home

**Fichier** : `app/(frontend)/page.tsx:181`
**Problème** : `process.env.NEXT_PUBLIC_SITE_URL ?? 'https://nimes-sud.catholique.fr'` viole la règle CLAUDE.md (« Ne jamais lire `process.env.*` ailleurs — passer par `getEnv()` »).
**Correction** : import `getEnv` + `const siteUrl = getEnv().NEXT_PUBLIC_SITE_URL`.

### F4 — Bug P1 : hooks invalidation cache manquants

**Fichiers** : `collections/Annonces.ts`, `collections/Homelies.ts`, `collections/Evenements.ts`, `collections/Groupes.ts`, `collections/Utilisateurs.ts` + nouveau `hooks/revalidateContentCache.ts`
**Problème** : les helpers `unstable_cache` dans `lib/home/get-home-feed.ts`, `lib/sitemap/*`, `lib/paroisses/*`, `lib/equipe/*` déclarent des tags (`annonces:published:<slug>`, `homelies:recent:<slug>`, `evenements:upcoming:<slug>`, `evenements:paroisse:<slug>`, `sitemap:annonces|homelies|evenements|groupes|equipe|paroisses`, `equipe:all`, `utilisateurs`) mais **aucun hook Payload** ne les invalidait. Conséquence : contenu publié non visible avant expiration TTL (jusqu'à 1 h sur certaines pages).
**Correction** : factory `makeRevalidateAfterChange` + `makeRevalidateAfterDelete` partagée, attachée à Annonces, Homelies, Evenements, Groupes (Utilisateurs déjà avait `equipe:all`, étendu avec `sitemap:equipe` + `utilisateurs`).

---

## Chantiers restants à traiter dans cette story

Ordonnés par sévérité.

### Tâche 1 — [P0] Vérifier le schéma `Paroisses.horairesEte/horairesHiver`

**Why** : story 7.2 (next mass countdown) et 7.6 (page paroisse) consomment `paroisse.horairesEte`/`horairesHiver` en JSON structuré. Si ces champs sont absents/null/texte libre en prod, `getNextMass()` peut lever une exception non gérée → home 500.
**How to apply** :
- Inspecter `collections/Paroisses.ts` et confirmer que les champs JSON existent avec un schéma typé.
- Vérifier que les 5 paroisses seedées (story 1.6) ont des horaires valides en DB Supabase prod & dev.
- Si `HorairesSchema.safeParse()` échoue dans `lib/horaires/get-next-mass.ts`, retourner un état `null` (bloc countdown masqué) plutôt que de propager l'erreur.
**Definition of done** : test unit `get-next-mass.test.ts` couvrant `horairesEte = null`, `horairesEte = ''`, `horairesEte = {}` (mal formé). Aucune exception levée.

### Tâche 2 — [P0] Source de vérité numéro d'urgence obsèques (`06 08 93 81 07`)

**Why** : le numéro est hardcodé dans story 7.2, 7.7, 7.8 (CTA + sticky banner). Si le diocèse change le numéro, c'est un code change → PR → deploy. Doit vivre dans `Settings.urgencyPhone` (global Payload story 1.5).
**How to apply** :
- Ajouter `urgencyPhone: { type: 'text' }` au global `Settings` (`collections/Settings.ts` ou `globals/Settings.ts`) si absent.
- Créer migration `20260513_xxx_settings_urgency_phone.ts`.
- Modifier `components/demarches/urgent-banner.tsx`, `components/demarches/demarche-cta.tsx`, et le bloc obsèques de 7.2 pour lire `getSetting('urgencyPhone')` avec fallback hardcodé sur l'ancien numéro.
- Seed la valeur initiale `+33 6 08 93 81 07`.
**Definition of done** : `grep -r '06 08 93 81 07' app/ components/ lib/` ne retourne plus de match dans le code applicatif (sauf seeds et tests).

### Tâche 3 — [P0] Audit XSS du `LexicalRenderer` (story 7.6, 7.9)

**Why** : `components/cms/lexical-renderer.tsx` rend la bio EAP (`bioPublique`) et les descriptions paroisse. Une revue rapide est nécessaire pour confirmer la whitelist de balises et le sanitize des liens externes.
**How to apply** :
- Vérifier que le `default` case du renderer retourne `null` (pas de fall-through vers les enfants pour les nœuds inconnus).
- Confirmer que les liens externes reçoivent `rel="noopener noreferrer"` et `target="_blank"` si externes ; jamais de `javascript:` ou `data:`.
- Ajouter un test unit qui injecte du Lexical JSON malicieux (`<script>`, `onerror`, `javascript:`) et vérifie que le rendu DOM ne contient ni script ni handler inline.
**Definition of done** : test `lexical-renderer.xss.test.tsx` ajouté et vert.

### Tâche 4 — [P1] Unifier `NEXT_PUBLIC_APP_URL` ↔ `NEXT_PUBLIC_SITE_URL`

**Why** : 6 pages détail (`annonces/[slug]`, `prier/homelies/[slug]`, `communaute/groupes/[slug]`, `communaute/annonces/[slug]`, `communaute/calendrier/[slug]`, `communaute/calendrier/page.tsx`) lisent `process.env.NEXT_PUBLIC_APP_URL` qui **n'est pas défini** dans `lib/env.ts`. Le fallback hardcoded est toujours utilisé. Inconsistance : `lib/env.ts` ne connaît que `NEXT_PUBLIC_SITE_URL`.
**How to apply** :
- Remplacer dans les 6 fichiers `process.env.NEXT_PUBLIC_APP_URL ?? 'https://nimes-sud.catholique.fr'` par `getEnv().NEXT_PUBLIC_SITE_URL`.
- Vérifier qu'aucun autre fichier (collections, hooks, lib) n'utilise `NEXT_PUBLIC_APP_URL`.
**Definition of done** : `grep -r 'NEXT_PUBLIC_APP_URL' .` ne retourne que des entrées dans `.env.example` et docs, ou rien si on supprime la variable du `.env`.

### Tâche 5 — [P1] Validation `?paroisse=` paramètre — audit transverse

**Why** : story 7.7 (hub démarches) et stories qui lisent `searchParams.paroisse` doivent valider strictement contre `VALID_PAROISSE_SET` (anti-XSS / param injection). La home le fait (`page.tsx:57`), mais les pages démarches/équipe ?
**How to apply** :
- Grep `searchParams.paroisse` et `searchParams\.paroisse` sur tout `app/(frontend)/`.
- Chaque accès doit passer par `resolveParoisseSlug()` ou équivalent avec validation `VALID_PAROISSE_SET.has(slug)`.
- Tester en e2e qu'un slug inconnu (`?paroisse=hacker`) ne crashe pas et tombe sur la paroisse par défaut.
**Definition of done** : test `e2e/paroisse-injection.spec.ts` couvrant home, /demarches, /equipe, /paroisses (5 viewports/routes).

### Tâche 6 — [P1] Endpoint `/api/horaires/next-mass` pour rafraîchissement client

**Why** : story 7.2 mentionne un refresh client à T+75 min pour passer à la messe suivante sans full reload. L'endpoint n'existe pas explicitement (seul `app/api/horaires/next-mass/` directory existe — vérifier le fichier `route.ts`).
**How to apply** :
- Si `app/api/horaires/next-mass/route.ts` est absent : créer un GET qui prend `?slug=<paroisse>` (validé) et retourne `getNextMass(slug, new Date())` en JSON.
- Le rate-limiter Cloudflare KV (`lib/rate-limit/kv.ts`) sur 60 req/min/IP.
- `next-mass-countdown.tsx` doit appeler cet endpoint à `T_messe_actuelle + 75min` (timer interne) et hydrater le state.
**Definition of done** : test e2e avec fake timer Playwright qui avance de 76 min et observe le passage à la messe suivante.

### Tâche 7 — [P1] Rate-limit `/api/onboarding/complete`

**Why** : story 7.3 spec cite « 5 POST / 60 s / userId » mais on n'a pas confirmé l'implémentation. Sans rate-limit, un user peut spam la finalisation et corrompre les flags CGU.
**How to apply** :
- Vérifier `app/api/onboarding/complete/route.ts` (créer si absent).
- Câbler `kvRateLimit({ key: 'onboarding:complete:' + userId, max: 5, windowSec: 60 })`.
- Retourner 429 avec `Retry-After` si dépassé.
**Definition of done** : test integration qui lance 6 POST → 6ᵉ reçoit 429.

### Tâche 8 — [P1] Anti-loop dans `relatedDemarches`

**Why** : story 7.8 mappe les démarches connexes manuellement. Risque qu'une démarche se suggère elle-même (`baptême → baptême`).
**How to apply** :
- Ajouter un test `related-demarches.test.ts` qui itère sur les 8 démarches et vérifie : `!relatedDemarches(slug).includes(slug)`.
- Idem : vérifier qu'il n'y a pas de cycle court (`A → B → A` n'est pas un bug en soi mais signaler).
**Definition of done** : test vert, mapping nettoyé si auto-loop détecté.

### Tâche 9 — [P2] A11y — hiérarchie de headings sur 3 pages

**Why** : story 7.6 corrigeait déjà un `<h2>` en doublon sur `demarche-timeline.tsx`. Les pages hub `/demarches`, `/equipe` et `/paroisses/[slug]` doivent être auditées : un seul `<h1>`, sections en `<h2>`, sous-sections en `<h3>`.
**How to apply** :
- Run axe-core dans Playwright sur les 3 pages, viewports mobile + desktop.
- Corriger les violations `heading-order` et `page-has-heading-one`.
**Definition of done** : axe e2e vert sur les 3 routes.

### Tâche 10 — [P2] OG image — forcer HTTPS et fallback

**Why** : story 7.5 mentionne un helper `ensureHttpsImage()` mais l'application transverse n'est pas garantie. Une image OG en HTTP sur une page HTTPS crée un mixed-content warning.
**How to apply** :
- Localiser `ensureHttpsImage()` dans `lib/seo/`.
- Confirmer qu'il est appelé dans `buildPageMetadata()` pour le champ `image`.
- Ajouter un test unit : input `http://...` → output `https://...` ou fallback default.
**Definition of done** : test vert + grep confirme l'appel dans `buildPageMetadata`.

### Tâche 11 — [P2] Tests E2E manquants à exécuter

**Why** : plusieurs stories ont écrit des e2e mais ne les ont pas exécutés en CI (notes story 7.7 l.368, 7.8 l.327, 7.10 l.162, 7.3).
**How to apply** :
- Run `pnpm e2e -- --grep '@epic-7'` sur l'ensemble des spec.
- Lister les failures et corriger ou skip avec justification.
- Marquer les specs `@epic-7` pour filtrage CI.
**Definition of done** : run e2e green sur tag `@epic-7`.

### Tâche 12 — [P2] Seed `seed-equipe-dev.ts` — garde NODE_ENV

**Why** : story 7.10 spec exige `if (NODE_ENV === 'production') return`. Si la garde manque, on risque de seed 10 fictifs en prod.
**How to apply** : ouvrir `scripts/seed-equipe-dev.ts`, vérifier/ajouter la garde en première ligne du `main()`.
**Definition of done** : la garde existe, test manuel `NODE_ENV=production node scripts/seed-equipe-dev.ts` retourne sans rien créer.

### Tâche 13 — [P2] Documentation : procédure scalabilité paroisses & démarches

**Why** : aujourd'hui `VALID_PAROISSES` et le catalogue `DEMARCHES` sont hardcodés en TS. Ajouter une 6ᵉ paroisse ou 9ᵉ démarche = code change + rebuild. Documenter le runbook.
**How to apply** : ajouter `docs/runbooks/add-paroisse.md` et `docs/runbooks/add-demarche.md` listant les fichiers à toucher (collections, lib/feed/params.ts, lib/demarches/catalog.ts, generateStaticParams, sitemap, etc.).
**Definition of done** : les deux runbooks existent et sont liés depuis `docs/index.md`.

### Tâche 14 — [P2] Relecture pastorale des 8 démarches du catalogue

**Why** : story 7.7 note que le contenu est rédigé par dev sans validation pastorale. Risque de formulations approximatives liturgiquement.
**How to apply** :
- Export du catalogue `lib/demarches/catalog.ts` en markdown lisible (`scripts/export-demarches-md.ts`).
- Envoyer au prêtre référent du diocèse (cf. `Settings.contactPastoral` si défini, sinon contact direct).
- Intégrer les retours et bumper `version` du catalogue.
**Definition of done** : email de validation archivé dans `docs/pastorale/demarches-validation-v1.md`, version bumpée à `1.1`.

### Tâche 15 — [P2] Validation Google Rich Results Test sur 6 routes clés

**Why** : story 7.5 ajoute le JSON-LD mais aucune validation manuelle Google n'est documentée.
**How to apply** :
- Pour chaque route — home, `/paroisses/bethleem`, `/equipe`, `/equipe/<slug>`, `/demarches`, `/demarches/bapteme` — coller l'URL preview dans https://search.google.com/test/rich-results et capturer le screenshot.
- Documenter dans `docs/seo/validation.md`.
**Definition of done** : 6 screenshots verts, doc à jour.

---

## Acceptance Criteria (AC)

- **AC-1** : F1, F2, F3, F4 reviewés et mergés (correctifs déjà appliqués).
- **AC-2** : Tâche 1 — schéma horaires validé en prod, fallback exception en place.
- **AC-3** : Tâche 2 — numéro urgence centralisé dans `Settings`, plus aucun hardcode applicatif.
- **AC-4** : Tâche 3 — audit XSS Lexical avec test dédié.
- **AC-5** : Tâche 4 — toutes les pages utilisent `getEnv().NEXT_PUBLIC_SITE_URL`.
- **AC-6** : Tâche 5 — paramètre `?paroisse=` validé strictement partout (test e2e).
- **AC-7** : Tâche 6 — endpoint `/api/horaires/next-mass` opérationnel et testé.
- **AC-8** : Tâche 7 — rate-limit onboarding/complete en place et testé.
- **AC-9** : Tâche 8 — anti-loop démarches connexes testé.
- **AC-10** : Tâches 9, 10 — a11y + OG https corrigés.
- **AC-11** : Tâches 11, 12 — e2e Epic 7 verts + seed prod-guarded.
- **AC-12** : Tâches 13, 14, 15 — runbooks, relecture pastorale, validation SEO documentés.

---

## Hors scope (renvoyé à Epic 9)

- Lighthouse / Web Vitals (Story 9.2)
- Audit a11y AAA complet (Story 9.3)
- Audit sécurité CSP & headers (Story 9.4)
- Sentry hookup (Story 9.1)
- Deploy production smoke (Story 9.11)

---

## Notes pour le dev agent

1. **Commencer par les correctifs déjà appliqués** — validez-les en lisant le diff de la rétro (commit accompagnant cette story).
2. Les tâches P0 (1, 2, 3) **bloquent le merge** de cette story.
3. Tâches P1 (4–8) doivent être faites mais peuvent être splittées si la PR devient trop grosse — privilégier 1 PR par tâche si > 200 lignes.
4. Tâches P2 (9–15) peuvent être faites en parallèle ; relecture pastorale (14) est asynchrone et peut courir pendant le dev.
5. Une fois cette story `done` → marquer `epic-7-retrospective: done` et passer à Epic 8 ou Epic 9 selon priorité produit.
