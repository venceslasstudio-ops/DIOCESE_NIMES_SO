# Epics — Paroisse Nîmes Sud-Ouest

> **Vision** : Une fois les 9 epics livrés, la PWA `nimes-sud.catholique.fr` est en production avec CMS, auth, notifications push + email digest, multi-paroisse, calendrier liturgique, communauté, modération, accessibilité AAA, Lighthouse 90+ mobile, et seed data NDE complète.
>
> **Méthode** : Chaque story est self-contained, prête à être sous-traitée à une instance Claude Opus 4.7 isolée. Le workflow BMad-Dev applique : analyse exhaustive → implémentation → revue → done.
>
> **Stack figée** (cf. `architecture.md`) : Next.js 15 App Router · TypeScript strict · Payload CMS v3 (Postgres adapter) · Supabase (DB + Auth + Storage) · Tailwind 4 + shadcn/ui · Cloudflare Pages (`@cloudflare/next-on-pages`) · Resend · Plausible · Web Push · Meilisearch self-hosted · rrule.js · Vitest · Playwright.
>
> **Source unique** : `_bmad-output/implementation-artifacts/sprint-status.yaml` reflète l'état temps-réel de chaque story.

---

## Vue d'ensemble des 9 epics

| # | Epic | Objectif | Critère de "done" |
|---|------|----------|---------------------|
| 1 | Foundation & Infrastructure | Bootstrap stack, déployable en preview, navbar Liquid Glass opérationnelle, auth fonctionnelle, CI/CD vert | Site `hello world` en preview Cloudflare avec admin Payload accessible et auth fonctionnelle |
| 2 | Paroisses & Annonces | Cloisonnement multi-paroisse, sélecteur, feed annonces, vie de la paroisse, workflow éditorial | Annonce publiée par contributeur visible filtre paroisse |
| 3 | Prier (AELF + Homélies + Intentions) | Lectures du jour, saint, calendrier liturgique, homélies texte+audio, intentions de prière | Page Prier complète avec lectures, saint, dernière homélie, intention soumise visible |
| 4 | Communauté | Calendrier custom + ICS, groupes, bénévolat, petites annonces, messagerie privée | Événement créé apparaît dans calendrier, ICS téléchargeable, mission peut être prise par paroissien |
| 5 | Notifications | Web Push + email digest hebdo + centre de notifications + préférences | Notification push reçue + email digest envoyé chaque mercredi |
| 6 | Profil, Paramètres & Modération | Profil utilisateur complet, préférences granulaires, dashboard modération, signalement, RGPD | Utilisateur peut éditer profil, choisir avatar saint, supprimer compte, modérateur peut traiter signalement |
| 7 | Accueil, Onboarding, SEO & Démarches catholiques | Page d'accueil orchestrant tout, onboarding 4 écrans, SEO complet, démarches sacramentelles, profils prêtres/EAP | Lighthouse 90+ mobile, sitemap valide, page démarches accessible |
| 8 | Feuille paroissiale, Sync WP, Donations & Search | PDF auto-généré, sync stub WP, page donations, search Meilisearch | Feuille PDF générée hebdo, search retourne résultats annonces+événements+groupes |
| 9 | Hardening & Launch | Sentry, audit perf/a11y/sec, légal, seed final, domaine prod | Production sur `nimes-sud.catholique.fr`, mentions légales en ligne, monitoring actif |

---

## Epic 1 : Foundation & Infrastructure

**Objectif** : poser un socle béton qui garantit que toutes les epics suivantes pourront être codées sans ré-architecturer. Tout doit être déployable, testable, observable, et conforme aux standards `CLAUDE.md` et `architecture.md`.

**Critère de complétion** : un commit sur `main` déclenche un déploiement preview Cloudflare Pages, l'admin Payload est accessible avec un super-admin, l'auth Supabase Magic Link + Google fonctionne, la navbar Liquid Glass tourne avec fallback CSS, le PWA shell est installable, les pipelines CI (lint+typecheck+vitest+playwright) sont verts, et un README rend tout reproductible par un nouveau dev en 30 min.

### Story 1.1 — Bootstrap Next.js 15 + TypeScript strict + tooling
Initialisation du repo, dépendances de base, ESLint/Prettier/Husky/lint-staged, structure de dossiers conforme à `CLAUDE.md`, scripts npm.

### Story 1.2 — Design tokens, fonts & shadcn/ui
Tailwind 4 configuré avec les CSS variables de `design.md` (Aura - Curation Flow), import polices Playfair Display + Geist via `next/font`, init shadcn/ui avec thème dérivé, dark mode `class`-based, tokens d'espacement (1/2/4/8/16/24/32/40 px).

### Story 1.3 — Bootstrap Payload CMS v3 embarqué + adapter Postgres Supabase
Installation Payload, route `/admin`, configuration de l'adapter `@payloadcms/db-postgres` pointé vers Supabase, schéma initial, super-admin seed.

### Story 1.4 — Supabase Auth + bridge Payload Utilisateurs
Magic Link + Google OAuth, callback `/auth/callback`, création/synchro automatique de l'utilisateur Payload à la première connexion, session cookie httpOnly, helper `getCurrentUser()` côté server.

### Story 1.5 — Globals Payload (Settings, Branding, Default Parish)
Globals : `Settings` (paroisse-par-défaut-visiteur-anonyme, brand colors override, contact urgences obsèques, n° DPO), `Branding` (logos, OG images), `LegalTexts` (mentions, CGU, confidentialité).

### Story 1.6 — Collection Paroisses + seed des 5 paroisses
Schéma complet `Paroisses` (cf. architecture.md), seed des 5 paroisses (Bethléem, NDE, Caissargues, St-Pierre, St-Césaire) avec horaires été/hiver, GPS, contact, couleur, slug.

### Story 1.7 — Collection Utilisateurs + RBAC + access control multi-paroisse
6 rôles, helpers d'access control réutilisables, cloisonnement multi-paroisse via relation `paroisses_contrib`, UI rôle dans `/admin`, hooks `beforeChange` pour empêcher escalade non autorisée.

### Story 1.8 — Collection Medias + Supabase Storage adapter
Upload images/audio/PDF via `@payloadcms/storage-s3` configuré pour Supabase Storage, transformations (resize, WebP/AVIF), bucket policies, types MIME autorisés, taille max.

### Story 1.9 — Generate Payload types + lib helpers
`payload generate:types` automatisé, `lib/payload/getPayloadHMR.ts`, `lib/payload/getCurrentUser.ts`, `lib/payload/serialize.ts` (Date → string), guards TS pour Lexical.

### Story 1.10 — Liquid Glass navbar (Clay Harmon) + fallback CSS + détection WebGL
Intégration repo `clayharmon/webgl-liquid-glass` dans `components/navbar/`, fallback CSS `backdrop-filter` si WebGL absent ou GPU faible (heuristique `navigator.gpu` + `WEBGL_debug_renderer_info`), positionnement bottom mobile / left desktop, slots pour 5 onglets + badge notifs.

### Story 1.11 — Zero-freeze tab navigation (prefetch + transitions)
`<Link prefetch>` agressif sur tous les onglets, View Transitions API (avec fallback `useTransition`), Server Components partout où possible, prefetch en arrière-plan au mount via `router.prefetch` pour les 5 onglets, test Playwright qui vérifie navbar reste 60fps pendant transition.

### Story 1.12 — PWA shell : manifest, service worker, icônes, theme color
`manifest.json` avec `name=Paroisse Nîmes Sud-Ouest`, `short_name=Nîmes Sud-Ouest Catho`, theme `#7A9E7E`, génération icônes (180/192/512 + splash iOS) via `pwa-asset-generator` depuis SVG source, `sw.js` avec stratégie de cache (Workbox).

### Story 1.13 — CI/CD Cloudflare Pages + GitHub Actions
`@cloudflare/next-on-pages`, workflow GHA (lint + typecheck + vitest + build + playwright + deploy preview), branche `main` → preview, tag `v*` → production, secrets management.

### Story 1.14 — Provisioning Resend + Plausible + VAPID + Logtail
Création comptes, configuration domaine Resend (DKIM, SPF, DMARC), site Plausible cookie-less, génération clés VAPID (web-push), setup Logtail/BetterStack free tier (1 GB/mois), variables d'environnement documentées.

### Story 1.15 — Test infrastructure (Vitest + Playwright + coverage 70%)
Vitest configuré pour unit + integration (jsdom + node), Playwright (Chromium + WebKit + Firefox + Mobile Chrome), test fixtures (test parish, test user, mock Supabase), coverage 70% gate (lib/ obligatoire), commandes `pnpm test`, `pnpm test:e2e`, `pnpm test:cov`.

### Story 1.16 — Error boundaries + logging Logtail + 404/500 stylés
`app/error.tsx`, `app/not-found.tsx`, `app/global-error.tsx`, `lib/logger.ts` (pino + Logtail transport), capture erreurs API Routes, fallback offline page.

### Story 1.17 — Login UI + auth callback + onboarding stub
`/connexion` (Magic Link + Google), `/auth/callback`, `/onboarding` (page stub avec choix paroisse + acceptation CGU), redirection après auth, logout.

### Story 1.18 — Smoke E2E + premier déploiement preview
Test Playwright "happy path" : ouvrir `/`, naviguer entre 5 onglets sans erreur, login Magic Link (mock), accéder `/admin`, déployer preview Cloudflare, valider URL fonctionnelle.

### Story 1.19 — Documentation reproductible
`README.md` (setup local 30 min), `ENV.md` (toutes les vars), `ARCHITECTURE_DECISIONS.md` (résumé des ADR), `ONBOARDING.md` (pour un nouveau contributeur tech), `CONTRIBUTING.md`.

---

## Epic 2 : Paroisses & Annonces & Vie Paroissiale

**Objectif** : permettre la publication d'annonces et l'affichage paroissialement filtré, avec workflow éditorial draft-review-publish, réactions, commentaires 1 niveau, signalements.

### Story 2.1 — Sélecteur de paroisse (pilule horizontale persistante)
### Story 2.2 — Collection Annonces + Lexical config + extraits auto
### Story 2.3 — Workflow éditorial draft → review → publish (Payload drafts)
### Story 2.4 — Feed annonces (Server Component + filtrage paroisse + pagination cursor)
### Story 2.5 — Détail d'annonce + partage + métadonnées OG
### Story 2.6 — Réactions emoji (🕊️🙏❤️✝️) — Supabase Realtime
### Story 2.7 — Commentaires 1 niveau + édition 5min + suppression
### Story 2.8 — Signalement de commentaire/annonce → ticket modération
### Story 2.9 — Filtre badwords-fr éditable + flag à modérer
### Story 2.10 — Collection VieParoisse (décès/mariage/baptême) + consentement photo
### Story 2.11 — Affichage Vie de la Paroisse sur accueil + paramétrage RGPD
### Story 2.12 — Notifications push & email sur publication d'annonce (handlers stub Epic 5)

---

## Epic 3 : Prier (AELF + Homélies + Intentions de prière)

**Objectif** : pôle spirituel quotidien : lectures, saint, calendrier liturgique, homélies, intentions.

### Story 3.1 — Client AELF (api.aelf.org) + cache 24h Postgres + fallback iframe
### Story 3.2 — Page `/prier` : lectures du jour + saint du jour + couleur liturgique
### Story 3.3 — Calendrier liturgique annuel (palette Aura adaptée)
### Story 3.4 — Collection Homelies + upload audio + transcript optionnel
### Story 3.5 — Page liste homélies + pagination + filtre prêtre/paroisse
### Story 3.6 — Page détail homélie + lecteur audio accessible (clavier, srt)
### Story 3.7 — Collection IntentionsPriere + workflow modération
### Story 3.8 — Page `/prier/intentions` (formulaire + flux validé)
### Story 3.9 — Bloc "Intention du jour" sur accueil + rotation aléatoire
### Story 3.10 — Notification push automatique sur nouvelle homélie

---

## Epic 4 : Communauté (Calendrier + Groupes + Bénévolat + Annonces entre paroissiens + Messagerie)

### Story 4.1 — Collection Evenements + champs RRULE + catégories spéciales (1er vendredi NDE)
### Story 4.2 — Calendrier custom mobile-first (vue agenda + vue mois) + rrule.js
### Story 4.3 — Endpoint `/api/calendar/[paroisse].ics` + `/api/calendar/liturgique.ics`
### Story 4.4 — Inscription événement (non-nominative : "+ X adultes / Y enfants" + annulation libre)
### Story 4.5 — Email confirmation inscription (Resend, optionnel selon coût)
### Story 4.6 — Collection Groupes + page annuaire + mini-espace groupe
### Story 4.7 — Collection Missions (bénévolat) + tableau missions + prise de mission
### Story 4.8 — Notification "mission correspond à ta paroisse"
### Story 4.9 — Petites annonces entre paroissiens (catégorie séparée + modération renforcée)
### Story 4.10 — Messagerie privée asynchrone (modèle inbox + thread + Supabase Realtime)
### Story 4.11 — Modération messagerie (signalement, blocage utilisateur)

---

## Epic 5 : Notifications (Push + Email digest + Centre)

### Story 5.1 — Subscription Web Push (`/api/push/subscribe`) + storage `push_subscription` user
### Story 5.2 — Envoi Web Push (`/api/push/send`) + retry + dead subscription cleanup
### Story 5.3 — Centre de notifications in-app (groupé par type, badge compteur)
### Story 5.4 — Préférences granulaires (annonces, homélies, événements, communauté, bénévolat)
### Story 5.5 — Email digest hebdo Resend (auto-agrégé mercredi + validation humaine 24h)
### Story 5.6 — Détection iOS non-installé + prompt installation persistant + opt-in email digest
### Story 5.7 — Newsletter publique (opt-in fidèles diocèse, page d'inscription)
### Story 5.8 — Hooks Payload `afterChange` → file d'attente notifications (debounce groupage)
### Story 5.9 — Cron mercredi 18h : compose digest, envoi groupe pilote pour validation
### Story 5.10 — Cron mercredi 21h : envoi digest final si validé

---

## Epic 6 : Profil, Paramètres & Modération

> **Re-cadrage Story 6.3** (2026-05-11) : la préférence notifications a été entièrement couverte par la story 5.4 (push/email/in-app/byType/byParoisse/quietHours). Pour ne pas dupliquer, la story 6.3 a été redéfinie comme **« Hub `/parametres` (navigation centrale) »** qui aggregue toutes les sous-pages Epic 6. Voir ADR-016.

### Story 6.1 — Page profil utilisateur (édition nom, paroisse, photo perso, bio, champs custom)
### Story 6.2 — Galerie avatars saints (curation domaine public) + fallback initiales
### Story 6.3 — Hub `/parametres` (navigation centrale, sections, indicateurs d'état)
### Story 6.4 — Paramètres apparence (thème clair/sombre/auto, taille texte 16-22px, densité, reduced-motion, palette liturgique opt)
### Story 6.5 — Paramètres calendriers à synchroniser (sub-cals .ics + token privé révocable)
### Story 6.6 — Paramètres confidentialité (visibilité profil, messagerie, bloqués, vie paroisse, cookies, consentements)
### Story 6.7 — Suppression de compte + export RGPD complet (JSON ZIP) + délai grâce 30 j
### Story 6.8 — Dashboard modération `/admin/moderation` (signalements, comptes à vérifier, commentaires flaggés, warnings/suspensions, audit, stats)
### Story 6.9 — Vérification compte workflow (utilisateur → utilisateur-vérifié, demande explicite, modération 1-clic)
### Story 6.10 — Code QR inauguration (vérification automatique fast-track lors d'événements physiques, toggle global, audit, anti-fraud)

---

## Epic 7 : Accueil, Onboarding, SEO & Démarches catholiques

### Story 7.1 — Page d'accueil orchestrée (sélecteur + prochain horaire + feed mixte + vie paroisse + cards Prier/Communauté)
### Story 7.2 — Bloc "Prochain horaire" avec countdown + détection messe spéciale
### Story 7.3 — Onboarding PWA 4 écrans (valeur + paroisse + notifs + CGU) skippable
### Story 7.4 — Sitemap XML dynamique + robots.txt
### Story 7.5 — Schema.org (Church, Event, Place, Person) + Open Graph + Twitter Cards
### Story 7.6 — Pages SEO par paroisse (`/paroisses/[slug]`) avec contenu unique + adresse + horaires
### Story 7.7 — Page "Démarches catholiques" hub (baptême, première communion, confession, mariage, obsèques, première messe curieux)
### Story 7.8 — Sous-pages démarches détaillées (CTA contact prêtre)
### Story 7.9 — Profils publics prêtres/EAP (`/equipe/[slug]`) + bio éditable
### Story 7.10 — Page "Notre équipe" (trombinoscope avec 10 personnes du context)

---

## Epic 8 : Feuille paroissiale, Sync WordPress, Donations & Search

### Story 8.1 — Génération feuille paroissiale auto (`@react-pdf/renderer`) + DA moderne N&B
### Story 8.2 — Hook `afterChange` annonces/horaires/intentions → régénération PDF
### Story 8.3 — Endpoint `/api/feuille/[paroisse]` + ETag + cache CDN
### Story 8.4 — Sync WordPress diocèse (stub : log + flag `wp_synced` + interface)
### Story 8.5 — Page `/dons` locale + missions + redirection `donnons-gard-catholique.fr`
### Story 8.6 — Pull dynamique campagnes donations (scraping ou API si dispo)
### Story 8.7 — Provisioning Meilisearch self-hosted (Fly.io) + abstraction `SearchProvider`
### Story 8.8 — Indexation Annonces + Homelies + Evenements + Groupes (hooks Payload)
### Story 8.9 — Search bar accessible (raccourci clavier `/`) + résultats UI (fuzzy + filtres)
### Story 8.10 — Recherche vocale optionnelle (Web Speech API)

---

## Epic 9 : Hardening & Launch

### Story 9.1 — Intégration Sentry frontend + backend (post-stabilisation)
### Story 9.2 — Audit Lighthouse mobile sur Android entrée de gamme (cible : 90+ tous critères)
### Story 9.3 — Audit a11y AAA (contraste 7:1, navigation clavier, lecteur d'écran)
### Story 9.4 — Audit sécurité (CSP, headers, RGPD, secrets rotation)
### Story 9.5 — Backup/restore strategy + documentation runbook
### Story 9.6 — Configuration domaine `nimes-sud.catholique.fr` + SSL + redirections
### Story 9.7 — Templates légaux (Mentions, CGU, Politique de confidentialité) + acceptation CGU obligatoire
### Story 9.8 — Seed data import : NDE complète (texte + photos) + placeholders 4 paroisses
### Story 9.9 — Page "Veille obsèques" 06 08 93 81 07 + intégration dans Démarches/Footer
### Story 9.10 — Acceptance test suite final (Playwright matrix complet sur chaque user-flow)
### Story 9.11 — Deploy production + smoke tests prod + monitoring 48h

---

## Dépendances inter-epics

```
Epic 1 ──┬── Epic 2 ──┬── Epic 5 (notifications hook annonces)
         ├── Epic 3 ──┤                    │
         ├── Epic 4 ──┤                    │
         └── Epic 6 ──┘ Epic 7 (orchestre tout)
                                │
                          Epic 8 (feuille paroissiale dépend des annonces, sync WP des événements)
                                │
                          Epic 9 (hardening final)
```

**Parallélisable** : Epics 2, 3, 4, 6 peuvent commencer une fois Epic 1 fini. Epic 5 a besoin que Epic 2 (annonces) et Epic 3 (homélies) aient des hooks `afterChange` exposés. Epic 7 orchestre les Epics 2-6 sur la home. Epic 8 dépend de la majorité des collections. Epic 9 final.
