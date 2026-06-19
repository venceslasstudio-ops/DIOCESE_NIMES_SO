# CLAUDE.md — Paroisse Nîmes Sud-Ouest

## Projet

Webapp communautaire PWA pour les 5 paroisses catholiques de l'ensemble Nîmes Sud-Ouest (Bethléem, Notre-Dame des Enfants, Caissargues, Saint-Pierre, Saint-Césaire). Sous-projet du diocèse de Nîmes (nimes-catholique.fr).

## Stack technique

- **Framework** : Next.js 15 (App Router) — TypeScript strict
- **CMS** : Payload CMS v3 (embarqué dans Next.js, route `/admin`)
- **Base de données** : Supabase **online** (PostgreSQL 17, projet `pwkguejpxaiilzdajlkk`, région `eu-west-3`) — utilisé par Payload via l'adapter postgres. Pas de Postgres local : tout passe par la DB Supabase distante.
- **Auth** : Supabase Auth (email + Google, Apple plus tard) — clés au nouveau format `sb_publishable_*` / `sb_secret_*`
- **Hébergement** : Vercel free tier (Hobby) — monolithe Next.js+Payload, projet Vercel branché sur le repo GitHub. Usage communautaire non lucratif (dons autorisés, développement bénévole) conforme à la Fair Use Hobby. Le worker Cloudflare `crons/` reste en place pour déclencher les `/api/cron/*` (Vercel Hobby limite les crons natifs). L'ancien déploiement Cloudflare Pages (`@cloudflare/next-on-pages`) est abandonné.
- **⚠️ Déploiement Vercel : JAMAIS sans demande EXPLICITE de l'utilisateur.** Ne jamais déclencher de deploy (`vercel deploy`, `vercel --prod`, merge vers la branche de prod) sans demande explicite.
- **⚠️ Économie de builds Vercel : le projet Vercel build CHAQUE push GitHub (toutes branches, preview incluses).** Les crédits Hobby sont limités : ne pas pusher à chaque commit. Committer localement au fil de l'eau, et **pusher de façon groupée** (fin de chantier cohérent, ou demande de l'utilisateur) — jamais plus de quelques pushs par jour. Recommandation côté dashboard Vercel (action utilisateur) : Settings → Git → limiter les deploys de preview ou "Ignored Build Step" sur les branches `feat/*`.
- **Styling** : Tailwind CSS 4 + shadcn/ui
- **Analytics** : Plausible (cookie-less)
- **Email** : Resend (transactionnel, newsletter)
- **Notifications** : Web Push API via service worker

## Structure du projet

```
app/
├── layout.tsx                    # Layout racine — navbar Liquid Glass persistante
├── (frontend)/
│   ├── page.tsx                  # Accueil — sélecteur de paroisse + feed
│   ├── prier/
│   │   ├── page.tsx              # Lectures du jour (AELF), saint du jour
│   │   ├── homelies/             # Liste et détail des homélies
│   │   └── intentions/           # Intentions de prière
│   ├── communaute/
│   │   ├── page.tsx              # Hub communauté
│   │   ├── calendrier/           # Calendrier filtrable par paroisse
│   │   ├── groupes/              # Annuaire des groupes et mouvements
│   │   ├── benevolat/            # Missions de bénévolat
│   │   └── annonces/             # Petites annonces entre paroissiens
│   ├── notifications/
│   │   └── page.tsx              # Centre de notifications groupées
│   └── parametres/
│       └── page.tsx              # Profil, notifs, apparence, calendriers, confidentialité
├── (payload)/admin/              # CMS Payload (auto-généré)
│   └── [[...segments]]/page.tsx
├── api/
│   ├── aelf/                     # Proxy cache API AELF
│   ├── calendar/                 # Endpoint .ics dynamique
│   ├── newsletter/               # Envoi newsletter Resend
│   └── webhook/                  # Webhook sync WordPress diocèse
collections/                      # Définitions Payload CMS
├── Paroisses.ts
├── Annonces.ts
├── Homelies.ts
├── Evenements.ts
├── IntentionsPriere.ts
├── Groupes.ts
├── Missions.ts
├── VieParoisse.ts                # Décès, mariages, baptêmes
├── Medias.ts
└── Utilisateurs.ts
hooks/                            # Hooks Payload
├── syncWordPress.ts              # afterChange → push événements vers WP REST API
├── sendNotification.ts           # afterChange → Web Push aux abonnés
├── generateFeuilleParoissiale.ts # afterChange → PDF auto (@react-pdf/renderer)
└── moderateContent.ts            # beforeChange → filtre modération
components/
├── navbar/                       # Navbar Liquid Glass (WebGL + fallback CSS)
├── ui/                           # Composants shadcn/ui customisés
├── parish-selector/              # Sélecteur de paroisse (pilule scrollable)
├── feed/                         # Composants du feed d'annonces
├── calendar/                     # Composants calendrier
└── onboarding/                   # Flux d'onboarding PWA
lib/
├── supabase/                     # Client Supabase (server + client)
├── aelf/                         # Client API AELF avec cache
├── push/                         # Utilitaires Web Push
└── utils/                        # Helpers partagés
public/
├── manifest.json                 # PWA manifest
├── sw.js                         # Service worker
└── icons/                        # Icônes PWA (192, 512)
```

## Conventions de code

### Nommage

- **Fichiers** : kebab-case (`parish-selector.tsx`, `sync-wordpress.ts`)
- **Composants React** : PascalCase (`ParishSelector`, `MassSchedule`)
- **Variables/fonctions** : camelCase (`getNextMass`, `parishSlug`)
- **Types/Interfaces** : PascalCase avec préfixe si nécessaire (`Parish`, `AnnonceWithAuthor`)
- **Collections Payload** : PascalCase au singulier (`Annonces`, `Homelies`)
- **Slugs de collection** : kebab-case (`vie-paroisse`, `intentions-priere`)
- **Routes** : kebab-case français (`/communaute/calendrier`, `/prier/homelies`)

### TypeScript

- Mode strict activé (`strict: true` dans tsconfig)
- Pas de `any` — utiliser `unknown` et type guards si nécessaire
- Toujours typer les props des composants
- Utiliser les types générés par Payload pour les collections
- Utiliser `satisfies` plutôt que `as` quand possible

### Composants React

- Functional components uniquement (pas de class components)
- Server Components par défaut — `'use client'` uniquement quand nécessaire
- Pas de composants de plus de 200 lignes — découper
- Colocated styles (Tailwind classes dans le JSX)
- Pas de logique métier dans les composants — extraire dans `lib/`

### Tailwind CSS

- Utiliser les CSS variables définies dans DESIGN.md pour les couleurs
- Préférer les classes utilitaires Tailwind aux styles inline
- Composants shadcn/ui comme base, customisés via le thème
- Responsive : mobile-first (`sm:`, `md:`, `lg:`)
- Dark mode : utiliser la classe `dark:` (toggle dans les paramètres + détection système)

### Supabase (DB online)

- **Toutes les opérations DB visent l'instance Supabase distante** (`pwkguejpxaiilzdajlkk.supabase.co`). Pas de Postgres local — ni docker, ni `supabase start`.
- Connexion dev + migrations : **Session Pooler** (`aws-1-eu-west-3.pooler.supabase.com:5432`, user `postgres.<project-ref>`) — IPv4-friendly, supporte les transactions DDL.
- Connexion runtime serverless (Vercel) : **Transaction Pooler** (port 6543) — à configurer via `DATABASE_URL` côté Vercel uniquement, jamais en local (pas de prepared statements ni LISTEN/NOTIFY).
- Connexion directe (`db.<project-ref>.supabase.co:5432`) : IPv6 only — ne pas utiliser sauf cas CI explicite via `DATABASE_URL_MIGRATE`.
- Clés API : nouveau format Supabase — `SUPABASE_PUBLISHABLE_KEY` (client, ex-anon) et `SUPABASE_SECRET_KEY` (serveur uniquement, ex-service_role). L'ancien format `SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_ROLE_KEY` est encore accepté par `lib/env.ts` en fallback.
- Toutes les variables Supabase sont validées par Zod dans `lib/env.ts`. Ne jamais lire `process.env.*` ailleurs — passer par `getEnv()`.
- Avant tout schéma : créer une migration Payload (`pnpm payload:migrate:create`), la commit, puis l'appliquer avec `pnpm payload:migrate`. Ne jamais modifier le schéma Postgres à la main via le SQL Editor Supabase.
- Le schema push automatique de Payload est **désactivé** (`db.push: false` dans `payload.config.ts`, cf. ADR-034). En cas de drift TS/DB, le `pnpm dev` ne corrige plus rien tout seul : il faut soit une migration de drop, soit restaurer le field dans la collection/global Payload. Vérifier `pnpm payload:migrate:status` après chaque pull qui touche aux collections.

### Payload CMS

- Chaque collection dans son propre fichier dans `collections/`
- Access control défini dans chaque collection (pas de config globale)
- Hooks dans le dossier `hooks/`, un fichier par hook
- Rich text : utiliser Lexical avec les features nécessaires, pas plus
- Uploads : stocker dans Supabase Storage via l'adapter
- Drafts activés sur les collections avec workflow de publication

### API et données

- API AELF : cacher les réponses 24h (les lectures changent quotidiennement)
- Endpoint .ics : généré dynamiquement, filtrable par paroisse et type
- Pas de fetch côté client pour les données publiques — SSR/SSG
- Données privées (notifications, messagerie) : fetch côté client avec Supabase Realtime
- Validation des inputs avec Zod
- **API routes Payload-dépendantes : `export const dynamic = 'force-dynamic'` obligatoire.** Sans ça, `next build` essaie d'analyser statiquement le module pendant "Collecting page data" et peut hang indéfiniment (workers idle, 0% CPU, Promises non-résolues sur la connexion Payload). Toutes les routes `app/api/**/route.ts` qui font `getPayload(...)` doivent avoir cette ligne ; un script a fait le mass-add le 2026-05-18, à reproduire pour toute nouvelle route. Cas similaire pour les RSC pages avec `generateStaticParams` qui touchent la DB : ajouter `force-dynamic`.
- **Frontend `app/(frontend)/layout.tsx` est `force-dynamic`.** Ce layout fait `Promise.all([getBranding, getAllParoisses, getSetting])` au render. Toutes les pages enfantes doivent aussi être `force-dynamic` (déjà appliqué en masse le 2026-05-18 sur les 59 page.tsx du frontend). Le CDN Vercel met en cache au niveau edge selon les en-têtes `Cache-Control` — pas de perte de perf.
- **Pool Postgres en build : `max: 5` + `connectionTimeoutMillis: 5000`.** En `next build`, plusieurs workers démarrent en parallèle ; avec `max: 1` (config prod historique), les workers se battent pour 1 connexion et hangent quand le pooler Supabase est saturé. `payload.config.ts:114` détecte `NEXT_PHASE === 'phase-production-build'` et élargit le pool. Le `connectionTimeoutMillis: 5000` garantit qu'une connexion lente fail-fast au lieu de hang silencieux.
- **Validation env en build : `NEXT_PHASE === 'phase-production-build'` dégrade en warning.** Vercel n'injecte `RESEND_API_KEY` / `VAPID_*` qu'au runtime des fonctions serverless ; les exiger pendant `next build` produit des throws en cascade pendant "Collecting page data". `lib/env.ts` gère déjà ce cas via la phase de build — ne pas retirer ce bypass sans réviser le pipeline de build. ⚠️ `SKIP_ENV_VALIDATION` ne doit servir qu'au build, jamais en env runtime Vercel (cf. `docs/ops/vercel-hardening-checklist.md`).
- **`critters` est devDep obligatoire** car `experimental.optimizeCss: true` dans `next.config.ts` l'utilise pour inliner les CSS critiques pendant `next build`. Sans, prerender des erreurs `Cannot find module 'critters'` sur /404, /500, etc.

### Performance (CRITIQUE)

- La navbar Liquid Glass (WebGL) DOIT rester dans le layout racine et ne JAMAIS se re-render
- Détecter le support WebGL : si absent ou GPU faible, fallback CSS `backdrop-filter: blur()`
- Code splitting : chaque onglet est un segment de route chargé à la demande
- Images : WebP/AVIF, lazy loading, srcset responsive
- Skeleton screens pendant le chargement — jamais de spinner brut
- `prefers-reduced-motion` : désactiver les animations pour les utilisateurs qui le demandent
- Target : Lighthouse 90+ sur mobile (Android entrée de gamme)
- Service worker : cache offline des lectures du jour, horaires de messe, et shell de l'app

### Accessibilité (WCAG AAA)

- Contraste minimum 7:1 pour le texte normal, 4.5:1 pour le texte large
- Tous les éléments interactifs focusables avec un outline visible
- Navigation au clavier complète
- Aria-labels sur tous les boutons iconiques
- Taille de texte de base : 16px minimum, ajustable dans les paramètres
- Labels explicites sur tous les champs de formulaire
- Alternative textuelle sur toutes les images

### Git

- Commits conventionnels : `feat:`, `fix:`, `chore:`, `docs:`
- Branches : `feat/nom-feature`, `fix/description`
- Un commit par changement logique
- Messages en français acceptés
- **Commit et push automatiques** : dès qu'un changement est validé (build/tests passants, comportement vérifié) ET qu'on franchit un cap dans le dev (story terminée, bug résolu, refacto cohérent, étape d'epic bouclée), commit et push directement sur la branche courante sans demander confirmation. Pas de commit "à mi-chemin" sur du code cassé. Exclu : opérations destructives (force-push, reset --hard, suppression de branches partagées) qui restent soumises à confirmation explicite.

## Les 5 paroisses

| Slug | Nom complet | Messe dominicale | Messe semaine |
|------|------------|-------------------|---------------|
| `bethleem` | Bethléem | Sam. 18h (été) / 18h30 (hiver) | Mer. 18h |
| `notre-dame-des-enfants` | Notre-Dame des Enfants | Dim. 10h | Ven. 18h30 |
| `caissargues` | Caissargues | Dim. 11h | Jeu. 18h |
| `saint-pierre` | Saint-Pierre | Dim. 10h | — |
| `saint-cesaire` | Saint-Césaire | Sam. 18h (été) / 18h30 (hiver) | — |

## Rôles utilisateur

| Rôle | Permissions |
|------|------------|
| `super-admin` | Tout. Gestion des rôles. |
| `pretre` | Publier homélies, pensées, annonces. Toutes paroisses. |
| `contributeur` | Annonces, événements, missions — limité à sa/ses paroisse(s). Workflow draft → publish. |
| `moderateur` | Valider commentaires et comptes. |
| `utilisateur-verifie` | Commenter, réagir, messagerie privée, intentions, inscriptions. |
| `utilisateur` | Lecture seule. Pas de commentaire ni messagerie. |

## Ne pas faire

- Ne pas utiliser Strapi ni aucun CMS externe — Payload CMS est intégré
- Ne pas ajouter de dépendance sans justification forte
- Ne pas écrire de CSS custom quand Tailwind suffit
- Ne pas mettre de logique dans les composants — les hooks et lib/ existent pour ça
- Ne pas oublier le fallback WebGL pour la navbar
- Ne pas faire de requêtes API côté client pour du contenu public (utiliser SSR)
- Ne pas hardcoder les horaires de messe — ils sont dans la collection `paroisses` Payload
- Ne pas ignorer le mobile — c'est la cible principale
- Ne co-signe jamais les pushs github, seul le compte venceslas studio doit signer les push github
- **Ne JAMAIS implémenter un rate limiter in-memory (`new Map()`) en production.** Vercel est stateless — chaque requête peut arriver sur une instance différente. Un rate limit in-memory ne protège rien. **Toujours utiliser `lib/rate-limit/kv.ts`** (`checkKVRateLimit`), adossé au store partagé `lib/kv/store.ts` (**Upstash Redis REST**, vars `UPSTASH_REDIS_REST_*` ou alias Vercel KV `KV_REST_API_*`). Le helper dégrade gracieusement (fail-open) sans store configuré. Provisioning : `docs/ops/vercel-hardening-checklist.md`.