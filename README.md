# Paroisse Nîmes Sud-Ouest

[![CI](https://github.com/venceslas-studio/DIOCESE_NIMES_SO_PLATEFORME/actions/workflows/ci.yml/badge.svg)](https://github.com/venceslas-studio/DIOCESE_NIMES_SO_PLATEFORME/actions)
[![Coverage](https://img.shields.io/badge/coverage-voir%20CI-lightgrey)](#)
[![Lighthouse Mobile](https://img.shields.io/badge/lighthouse-90%2B-green)](#)
[![Deploy](https://img.shields.io/badge/deploy-Cloudflare%20Pages-orange)](https://paroisse-nimes-sud.pages.dev)

Webapp communautaire PWA pour les 5 paroisses catholiques de l'ensemble Nîmes Sud-Ouest
(Bethléem, Notre-Dame des Enfants, Caissargues, Saint-Pierre, Saint-Césaire).
Sous-projet du diocèse de Nîmes — domaine cible : **nimes-sud.catholique.fr**.

## Stack

Next.js 15 (App Router) · TypeScript strict · Payload CMS v3 embarqué (route `/admin`) ·
Supabase (PostgreSQL + Auth + Storage) · Tailwind CSS 4 + shadcn/ui ·
Cloudflare Pages · Plausible · Resend · Web Push

## Setup local

> Durée estimée : 20-30 min pour un développeur familier de Next.js.

### Prérequis

```bash
node -v   # doit afficher v20.x ou supérieur
pnpm -v   # doit afficher v9.x ou supérieur — le projet refuse npm/yarn (engine-strict)
```

Comptes requis : Supabase (gratuit), Cloudflare (gratuit), GitHub.

### Installation

```bash
# 1. Cloner le dépôt
git clone https://github.com/venceslas-studio/DIOCESE_NIMES_SO_PLATEFORME.git
cd DIOCESE_NIMES_SO_PLATEFORME

# 2. Copier et remplir les variables d'environnement
cp .env.example .env.local
# Éditer .env.local avec vos credentials Supabase, Payload secret, etc.
# Voir ENV.md pour le détail de chaque variable.

# 3. Installer les dépendances
pnpm install

# 4. Appliquer les migrations Payload et seeder les données initiales
pnpm payload:migrate
pnpm seed          # crée le super-admin (credentials affichés une seule fois)
pnpm seed:paroisses  # seed les 5 paroisses

# 5. Lancer le serveur de développement
pnpm dev   # → http://localhost:3000
```

L'admin Payload est accessible sur `http://localhost:3000/admin`.
Les credentials super-admin sont générés par le seed (affichés dans le terminal une seule fois).

## Commandes essentielles

| Commande                      | Description                                                |
| ----------------------------- | ---------------------------------------------------------- |
| `pnpm dev`                    | Serveur de développement (http://localhost:3000)           |
| `pnpm build`                  | Build Next.js standard                                     |
| `pnpm build:cf`               | Build Cloudflare Pages (`next-on-pages`)                   |
| `pnpm lint`                   | ESLint                                                     |
| `pnpm lint:fix`               | ESLint avec correction automatique                         |
| `pnpm format`                 | Prettier sur tout le projet                                |
| `pnpm typecheck`              | Vérification TypeScript sans émission                      |
| `pnpm test`                   | Tests unitaires Vitest                                     |
| `pnpm test:cov`               | Tests + rapport de couverture                              |
| `pnpm test:e2e`               | Tests E2E Playwright                                       |
| `pnpm test:all`               | Couverture + E2E                                           |
| `pnpm seed`                   | Seed bootstrap super-admin                                 |
| `pnpm seed:paroisses`         | Seed des 5 paroisses                                       |
| `pnpm payload:migrate`        | Appliquer les migrations Payload                           |
| `pnpm payload:migrate:create` | Créer une nouvelle migration                               |
| `pnpm payload:generate:types` | Regénérer les types TypeScript Payload                     |
| `pnpm supabase:types`         | Regénérer les types depuis le schéma Supabase              |
| `pnpm smoke`                  | Pipeline de smoke complet (typecheck + lint + build + E2E) |

## Structure du projet

```
app/
├── layout.tsx              # Navbar Liquid Glass persistante (racine)
├── (frontend)/             # Routes publiques (5 onglets)
│   ├── page.tsx            # Accueil — sélecteur de paroisse + feed
│   ├── connexion/          # Page de connexion (magic link + Google)
│   ├── onboarding/         # Flux d'onboarding PWA
│   ├── prier/              # Lectures AELF + homélies + intentions
│   ├── communaute/         # Calendrier + groupes + bénévolat + annonces
│   ├── notifications/      # Centre de notifications
│   └── parametres/         # Profil, notifs, apparence, confidentialité
├── (payload)/admin/        # CMS Payload (auto-généré)
├── api/                    # API Routes (aelf, logs, onboarding, auth)
collections/                # Définitions Payload CMS (Paroisses, Annonces…)
components/                 # Composants React (navbar, ui, auth, onboarding…)
lib/                        # Helpers partagés (supabase, logger, hooks…)
public/                     # Assets statiques, manifest.json, sw.js, icons PWA
docs/                       # Documentation technique et runbooks
```

Voir `.claude/CLAUDE.md` pour les conventions de code détaillées et la structure complète.

## Contribuer

Lire [CONTRIBUTING.md](CONTRIBUTING.md) avant d'ouvrir une PR.
Pour les nouveaux contributeurs, commencer par [ONBOARDING.md](ONBOARDING.md).

## Liens utiles

| Ressource                | URL                                                                    |
| ------------------------ | ---------------------------------------------------------------------- |
| Preview Cloudflare Pages | https://paroisse-nimes-sud.pages.dev                                   |
| Payload Admin (preview)  | https://paroisse-nimes-sud.pages.dev/admin                             |
| Supabase Dashboard       | https://supabase.com/dashboard/project/`<project-ref>` (accès interne) |
| Plausible Analytics      | https://plausible.io (voir `NEXT_PUBLIC_PLAUSIBLE_DOMAIN`)             |
| Logtail / Better Stack   | https://logs.betterstack.com                                           |
| Documentation interne    | [docs/README.md](docs/README.md)                                       |
| Décisions d'architecture | [ARCHITECTURE_DECISIONS.md](ARCHITECTURE_DECISIONS.md)                 |

## Licence

Apache 2.0 — voir [LICENSE](LICENSE).
Attributions des librairies tierces : [NOTICE.md](NOTICE.md).
