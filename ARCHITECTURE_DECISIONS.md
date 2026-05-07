# Architecture Decisions — Paroisse Nîmes Sud-Ouest

Historique des décisions d'architecture structurantes prises pendant l'Epic 1.
Format : ADR court (contexte · décision · alternatives rejetées · conséquences).

---

## ADR-01 : Next.js App Router + Payload CMS embarqué

**Date** : 2026-01  
**Statut** : accepté

### Contexte

Le projet nécessite un CMS pour des contributeurs non-techniques et une webapp performante mobile-first.
Un serveur séparé (headless CMS + frontend) augmente la complexité opérationnelle et les coûts.

### Décision

Payload CMS v3 embarqué dans Next.js via l'adapter natif. Un seul process, un seul déploiement, une seule codebase. L'admin Payload vit sur `/admin`, les collections Payload sont les tables PostgreSQL.

### Alternatives rejetées

- **Strapi** : serveur séparé, coût d'hébergement supplémentaire, admin non customisable, multi-tenant complexe
- **Sanity** : Content Lake propriétaire, coûteux à l'échelle, vendor lock-in fort
- **CMS custom from scratch** : risque UX élevé, temps de développement excessif

### Conséquences

- \+ Un seul déploiement sur Cloudflare Pages
- \+ Types générés par Payload utilisables dans le frontend Next.js
- \+ Pas de latence réseau entre frontend et CMS (même process)
- − Build plus lourd (Payload + Next.js ensemble)
- ! Les migrations Payload doivent précéder tout changement de schéma

---

## ADR-02 : Supabase comme backend-as-a-service

**Date** : 2026-01  
**Statut** : accepté

### Contexte

Budget 0 €/mois. Besoins : authentification, stockage fichiers, données temps réel (notifications, messagerie future), PostgreSQL.

### Décision

Supabase free tier (500 Mo DB, 1 Go storage, 50k MAU auth, Realtime inclus).
Payload utilise l'adapter PostgreSQL pointé vers Supabase (Session Pooler en dev, Transaction Pooler en production serverless).

### Alternatives rejetées

- **PlanetScale** : MySQL uniquement — incompatible Payload v3 (PostgreSQL requis)
- **Neon** : pas de Realtime ni Auth intégrés, coût supplémentaire pour ces services
- **PostgreSQL self-hosted** : coût hébergement, maintenance ops à assumer

### Conséquences

- \+ Auth, DB, Storage et Realtime dans une seule interface
- \+ Free tier généreux pour un projet paroissial
- − Dépendance à un seul fournisseur
- ! Connexion directe (IPv6 only) — utiliser Session Pooler pour dev/CI

---

## ADR-03 : Cloudflare Pages

**Date** : 2026-01  
**Statut** : accepté

### Contexte

Bande passante illimitée gratuite, CDN mondial, support Next.js via adapter officiel, cible mobile sur réseaux lents.

### Décision

Cloudflare Pages avec `@cloudflare/next-on-pages`. Les API routes tournent sur Cloudflare Workers.

### Alternatives rejetées

- **Vercel** : hobby gratuit limité, coûteux en prod (bandwidth, serverless executions)
- **Netlify** : même problématique de coût à l'échelle
- **VPS** : maintenance ops, pas de CDN mondial natif

### Conséquences

- \+ CDN mondial — performances optimales même sur mobile 3G
- \+ 100k Workers requests/jour gratuit
- − Certaines features Next.js nécessitent des ajustements (ISR, middleware complexe)
- ! Pas de `nodejs_compat` natif pour toutes les APIs — tester chaque lib de Node.js

---

## ADR-04 : Navbar Liquid Glass persistante

**Date** : 2026-01  
**Statut** : accepté

### Contexte

La navbar doit rester stable entre les navigations — aucun freeze ni flash, même sur Android entrée de gamme.
Le WebGL shader ne doit être initialisé qu'une seule fois.

### Décision

La navbar est dans `app/layout.tsx` racine (hors de tout segment de route). Le contenu de chaque onglet est rendu dans des segments imbriqués. L'effet WebGL est détecté à l'hydration — fallback `backdrop-filter: blur()` si WebGL absent ou GPU insuffisant.

### Alternatives rejetées

- **Navbar dans chaque layout d'onglet** : re-render à chaque navigation, shader réinitialisé
- **CSS pur** : pas d'effet liquid glass fidèle, dégradation visuelle majeure sur les cibles visuelles

### Conséquences

- \+ Shader initialisé une seule fois — 0 freeze entre onglets
- \+ Fallback gracieux pour 100% des navigateurs
- − Layout racine difficile à tester (WebGL simulé en test)
- ! `'use client'` uniquement sur le canvas WebGL — le reste reste Server Component

---

## ADR-05 : Cloisonnement multi-paroisse via Access Control Payload

**Date** : 2026-01  
**Statut** : accepté

### Contexte

5 paroisses avec du contenu propre et du contenu partagé. Les contributeurs ne doivent modifier que le contenu de leurs paroisses.

### Décision

Chaque collection avec du contenu paroissial a un champ `paroisses` (relation many-to-many). L'access control Payload vérifie que l'utilisateur a les droits sur au moins une des paroisses du document. Les prêtres et super-admins ont accès à tout.

### Alternatives rejetées

- **Multi-tenancy via schémas PostgreSQL séparés** : complexité majeure, pas supporté nativement par Payload
- **Applications séparées par paroisse** : 5× les coûts, 5× la maintenance, impossibilité de contenu partagé

### Conséquences

- \+ Modèle de données unifié, une seule codebase
- \+ Contenu inter-paroisses possible nativement
- − Access control à maintenir dans chaque collection
- ! Tester les permissions à chaque nouvelle collection

---

## ADR-06 : Sync WordPress diocèse via hooks + cron

**Date** : 2026-01  
**Statut** : accepté

### Contexte

Les événements créés dans l'app doivent apparaître sur le calendrier WordPress de nimes-catholique.fr.

### Décision

Hook Payload `afterChange` sur la collection `Evenements` qui push vers l'API REST WordPress.
Court terme : flag `wp_synced` + script cron quotidien.
Long terme (v1.1) : webhook bidirectionnel avec l'agence Hybride Conseil.

### Alternatives rejetées

- **Sync bidirectionnel dès v1** : complexité trop élevée, dépendance à l'agence WP
- **iCal embed** : unidirectionnel seulement, pas de sync en temps réel

### Conséquences

- \+ Découplage progressif — WordPress peut continuer de fonctionner sans l'app
- − Dépendance à un token WordPress d'auth
- ! Le mapping des champs événement → post WP doit rester documenté

---

## ADR-07 : Vitest + Playwright pour les tests

**Date** : 2026-02  
**Statut** : accepté

### Contexte

Le projet nécessite une pyramide de tests fiable : unitaires (lib/, composants), intégration (Payload, DB), E2E (parcours utilisateurs). La stack doit être compatible TypeScript strict et Cloudflare Workers edge.

### Décision

- **Vitest** pour les tests unitaires et d'intégration (compatible ESM natif, API Jest, rapide en watch mode)
- **Playwright** pour les tests E2E (multi-browser, screenshots CI, trace viewer)
- Seuils de couverture : 70% branches, 90% fonctions sur `lib/` et `components/`

### Alternatives rejetées

- **Jest** : configuration ESM complexe avec Next.js 15, plus lent que Vitest
- **Cypress** : plus lourd que Playwright, moins adapté au CI headless
- **Testing Library seul** : pas de tests E2E navigateur complets

### Conséquences

- \+ Configuration unifiée (vitest.config.ts) pour unitaires et intégration
- \+ `pnpm test:all` lance couverture + E2E en une commande
- − Deux runners différents (Vitest + Playwright) — deux configs à maintenir
- ! Les tests d'intégration pointent vers Supabase distant — nécessite `.env.local`

---

## ADR-08 : Logtail (Better Stack) pour les logs structurés

**Date** : 2026-02  
**Statut** : accepté

### Contexte

Les Cloudflare Workers ne persistent pas les logs localement. Il faut un service externe pour les logs d'erreurs, d'audit et de debug en production.

### Décision

Better Stack Logs (Logtail) via `@logtail/next`. Logs structurés JSON avec niveau (debug/info/warn/error), contexte (userId, paroisse, route). Free tier suffisant (1 Go/mois).

### Alternatives rejetées

- **Sentry** : orienté erreurs frontend, pas logs structurés applicatifs — prévu post-launch (Epic 9)
- **Datadog** : trop coûteux pour un projet paroissial
- **console.log Cloudflare** : pas persistant, pas searchable

### Conséquences

- \+ Logs searchables et alertables depuis Better Stack
- \+ Intégration Next.js native via `lib/logger/`
- − Dépendance à un service tiers supplémentaire
- ! Ne pas logger de données personnelles (RGPD) — userId uniquement, jamais email/nom

---

## ADR-09 : Magic Link + Google OAuth via Supabase Auth

**Date** : 2026-02  
**Statut** : accepté

### Contexte

La cible est une communauté paroissiale — beaucoup d'utilisateurs ont du mal avec les mots de passe.
Pas de gestion de mots de passe côté app = surface d'attaque réduite.

### Décision

Authentification via Supabase Auth :

- **Magic link** (email) comme méthode principale — aucun mot de passe à gérer
- **Google OAuth** comme alternative rapide
- **Apple OAuth** différé (complexité de certification Apple)

Flow : Supabase Auth → callback `/auth/callback` → création/mise à jour utilisateur Payload → session cookie httpOnly.

### Alternatives rejetées

- **NextAuth** : surcouche supplémentaire inutile au-dessus de Supabase Auth
- **Credentials (password)** : surface d'attaque, support mot de passe oublié à implémenter
- **Auth Payload natif uniquement** : pas d'OAuth, gestion des sessions plus complexe

### Conséquences

- \+ Zéro gestion de mots de passe
- \+ Supabase gère les tokens, le rate limiting, le MFA futur
- − Magic link dépend de la délivrabilité email (Resend requis en prod)
- ! Le bridge Supabase → Payload doit rester synchronisé à chaque login

---

## ADR-10 : Meilisearch self-hosted (Fly.io) + abstraction SearchProvider

**Date** : 2026-03  
**Statut** : accepté _(implémentation Epic 8)_

### Contexte

La recherche full-text PostgreSQL (`tsvector`) ne suffit pas pour une expérience de recherche fluide (fuzzy, typos, filtres instantanés). Algolia est trop coûteux.

### Décision

Meilisearch self-hosted sur Fly.io (free tier, ~256 Mo RAM suffisant pour le volume paroissial).
Abstraction `SearchProvider` dans `lib/search/` pour découpler le code applicatif du moteur de recherche.

### Alternatives rejetées

- **Algolia** : free tier limité à 10k documents, puis coûteux
- **Typesense** : moins mature que Meilisearch, hébergement similaire
- **PostgreSQL full-text** : pas de fuzzy, pas de ranking de pertinence, UI moins fluide

### Conséquences

- \+ Recherche fuzzy, typo-tolérante, instantanée
- \+ Abstraction permet de changer de moteur sans toucher aux composants
- − Infrastructure supplémentaire à maintenir (Fly.io)
- ! Indexation initiale et hooks `afterChange` Payload à implémenter en Epic 8

---

## ADR-11 : Calendrier custom + rrule.js (vs FullCalendar)

**Date** : 2026-03  
**Statut** : accepté _(implémentation Epic 4)_

### Contexte

Le calendrier doit être mobile-first, filtrable par paroisse et type, et supporter les récurrences (messes hebdomadaires, temps liturgiques). FullCalendar est lourd (~200 Ko gzippé) et peu customisable visuellement.

### Décision

Calendrier custom en React + Tailwind avec `rrule.js` pour le calcul des récurrences.
Vue mobile : liste chronologique par semaine. Vue desktop : grille mensuelle.

### Alternatives rejetées

- **FullCalendar** : bundle trop lourd (~200 Ko), dépendance jQuery résiduelle, dark mode difficile
- **React Big Calendar** : même problème de poids, peu adapté au mobile
- **Calendrier statique sans récurrence** : impossibilité de gérer les messes hebdomadaires

### Conséquences

- \+ Bundle minimal — `rrule.js` ~15 Ko gzippé
- \+ Contrôle total sur l'UX mobile et le thème
- − Développement plus long que FullCalendar clé en main
- ! Les règles RRULE doivent être testées unitairement (récurrences complexes)

---

## ADR-12 : Email digest hebdo Resend pour iOS non-installé

**Date** : 2026-03  
**Statut** : accepté _(implémentation Epic 5)_

### Contexte

Sur iOS, les notifications push ne fonctionnent que si la PWA est installée à l'écran d'accueil.
Un pourcentage significatif d'utilisateurs iOS n'installe pas la PWA.

### Décision

Si un utilisateur iOS n'a pas de subscription Web Push active après 7 jours, proposer un fallback email digest hebdomadaire (Resend).
L'opt-in est explicite — pas d'email sans consentement.

### Alternatives rejetées

- **SMS** : coût prohibitif, RGPD plus contraignant
- **Ignorer le problème** : perte des utilisateurs iOS → cible importante (communauté catholique plus âgée)
- **Forcer l'installation PWA** : friction trop élevée, taux d'abandon fort

### Conséquences

- \+ Couverture notifications pour 100% des utilisateurs
- \+ Resend déjà intégré pour les emails transactionnels
- − Complexité de détection "iOS non-installé"
- ! Respecter scrupuleusement le consentement RGPD pour les emails marketing

---

## ADR-13 : Workflow éditorial (auto-publish prêtres, draft pour contributeurs)

**Date** : 2026-03  
**Statut** : accepté _(implémentation Epic 2)_

### Contexte

Deux profils d'auteurs aux niveaux de confiance différents :

- **Prêtres** : publient du contenu officiel — leur parole engage la paroisse
- **Contributeurs** : bénévoles — leur contenu doit être relu avant publication

### Décision

- Prêtres et super-admins : publication directe (`status: published` sans review)
- Contributeurs : draft obligatoire → revue par un prêtre ou modérateur → publication
- Payload drafts activés sur les collections `Annonces`, `Evenements`, `IntentionsPriere`

### Alternatives rejetées

- **Review obligatoire pour tous** : trop de friction pour les prêtres
- **Publication libre pour tous** : risque de contenu inapproprié ou erroné
- **Modération a posteriori** : contenu potentiellement problématique visible avant revue

### Conséquences

- \+ Qualité éditoriale garantie sans freiner les prêtres
- \+ Flux de travail clair pour les bénévoles
- − Access control à différencier par rôle dans chaque collection
- ! Les drafts Payload nécessitent le champ `_status` dans chaque collection concernée
