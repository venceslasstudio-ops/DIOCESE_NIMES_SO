# Changelog

Tous les changements notables de ce projet sont documentés ici.

Format : [Keep a Changelog](https://keepachangelog.com/fr/1.0.0/)  
Versionnement : [SemVer](https://semver.org/lang/fr/)

---

## [Unreleased]

_Rien pour l'instant — toutes les stories Epic 1 sont dans v0.1.0._

---

## [0.1.0] — 2026-05-08 (Epic 1 — Foundation & Infrastructure)

### Ajouté

**Infrastructure & CI/CD (stories 1.1, 1.13, 1.18)**

- Bootstrap Next.js 15 (App Router) + TypeScript strict + pnpm
- Pipeline CI/CD GitHub Actions (lint, typecheck, tests, build Cloudflare Pages)
- Déploiement preview sur Cloudflare Pages à chaque PR
- Smoke E2E Playwright sur l'environnement preview

**Design & UI (stories 1.2, 1.10, 1.11)**

- Design tokens Tailwind CSS 4 + shadcn/ui + thème light/dark
- Navbar Liquid Glass WebGL avec fallback CSS (`backdrop-filter: blur()`)
- Navigation zero-freeze entre onglets (7 couches : prefetch, Server Components, View Transitions…)

**CMS & Base de données (stories 1.3, 1.5, 1.6, 1.7, 1.8, 1.9)**

- Payload CMS v3 embarqué dans Next.js — connecté à Supabase PostgreSQL
- Collections : Paroisses, Annonces, Homélies, Événements, Intentions, Groupes, Missions, VieParoisse, Médias, Utilisateurs
- Seed des 5 paroisses (Bethléem, Notre-Dame des Enfants, Caissargues, Saint-Pierre, Saint-Césaire)
- RBAC complet : 6 rôles (super-admin, prêtre, contributeur, modérateur, utilisateur-vérifié, utilisateur)
- Uploads médias vers Supabase Storage S3
- Globals Payload : paramètres du site, branding, mentions légales, CGU

**Authentification (stories 1.4, 1.17)**

- Bridge Supabase Auth → Payload User (magic link + Google OAuth)
- Page de connexion `/connexion` + callback `/auth/callback`
- Stub d'onboarding utilisateur + acceptation CGU

**PWA (story 1.12)**

- Manifest PWA avec icônes 192/512 + splash screens
- Service worker : cache offline (shell, lectures, horaires)

**Provisioning services (story 1.14)**

- Intégration Resend (emails transactionnels)
- Intégration Plausible (analytics cookie-less)
- Clés VAPID (Web Push)
- Intégration Logtail / Better Stack (logs structurés)

**Tests (story 1.15)**

- Infrastructure Vitest (tests unitaires + intégration)
- Infrastructure Playwright (tests E2E)
- Rapport de couverture — seuils : 70% branches, 90% fonctions

**Qualité (story 1.16)**

- Error boundaries React (`error.tsx`, `global-error.tsx`)
- Pages d'erreur 404 (`not-found.tsx`) et 500
- Page offline PWA
- Page de maintenance
- API logs structurés (`/api/logs`)

**Documentation (story 1.19)**

- `README.md` — setup local en 30 min, commandes, structure
- `ENV.md` — documentation complète de toutes les variables d'environnement
- `ARCHITECTURE_DECISIONS.md` — ADR-01 à ADR-13
- `ONBOARDING.md` — guide nouveau contributeur
- `CONTRIBUTING.md` — conventions de contribution
- `docs/` — index, architecture (overview, data-flow, access-control), runbooks
- `docs/runbooks/content-editorial.md` — guide bénévoles/prêtres

---

[Unreleased]: https://github.com/venceslas-studio/DIOCESE_NIMES_SO_PLATEFORME/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/venceslas-studio/DIOCESE_NIMES_SO_PLATEFORME/releases/tag/v0.1.0
