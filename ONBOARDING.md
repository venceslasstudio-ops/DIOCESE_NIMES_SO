# ONBOARDING.md — Nouveau contributeur technique

Bienvenue sur la plateforme Paroisse Nîmes Sud-Ouest.
Ce guide est destiné à un **nouveau développeur** — pas à Samy qui connaît déjà le projet.
Durée estimée : 30 minutes pour être opérationnel.

---

## Pour qui

- Développeur rejoignant le projet pour la première fois
- Niveau requis : familier avec Next.js ou React, connaît TypeScript

---

## Prérequis

### Outils locaux

| Outil   | Version minimale | Installation                                           |
| ------- | ---------------- | ------------------------------------------------------ |
| Node.js | 20.x LTS         | [nodejs.org](https://nodejs.org) ou `nvm install 20`   |
| pnpm    | 9.x              | `npm install -g pnpm@latest`                           |
| Git     | 2.x              | inclus sur macOS/Linux                                 |
| VSCode  | récent           | [code.visualstudio.com](https://code.visualstudio.com) |

### Comptes requis

| Service                              | Pourquoi                       | Gratuit         |
| ------------------------------------ | ------------------------------ | --------------- |
| [GitHub](https://github.com)         | Accès au dépôt                 | Oui             |
| [Supabase](https://supabase.com)     | Base de données, auth, storage | Oui (free tier) |
| [Cloudflare](https://cloudflare.com) | Déploiement Pages              | Oui (free)      |

Samy vous transmet les accès Supabase et Cloudflare du projet en direct.

---

## Étape 1 — Cloner le dépôt

```bash
git clone https://github.com/venceslas-studio/DIOCESE_NIMES_SO_PLATEFORME.git
cd DIOCESE_NIMES_SO_PLATEFORME
```

---

## Étape 2 — Configurer l'environnement

```bash
cp .env.example .env.local
```

Ouvrir `.env.local` et remplir les variables suivantes (les autres peuvent attendre) :

| Variable                               | Valeur                                   | Où la trouver                                                    |
| -------------------------------------- | ---------------------------------------- | ---------------------------------------------------------------- |
| `DATABASE_URL`                         | URI Session Pooler Supabase              | Supabase Dashboard → Project Settings → Database → Shared Pooler |
| `PAYLOAD_SECRET`                       | 32 chars aléatoires                      | `openssl rand -hex 32`                                           |
| `NEXT_PUBLIC_SITE_URL`                 | `http://localhost:3000`                  | fixe pour le dev                                                 |
| `SUPABASE_URL`                         | `https://xxxx.supabase.co`               | Supabase Dashboard → API                                         |
| `SUPABASE_PUBLISHABLE_KEY`             | `sb_publishable_*`                       | Supabase Dashboard → API                                         |
| `SUPABASE_SECRET_KEY`                  | `sb_secret_*`                            | Supabase Dashboard → API                                         |
| `NEXT_PUBLIC_SUPABASE_URL`             | même que `SUPABASE_URL`                  | —                                                                |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | même que `SUPABASE_PUBLISHABLE_KEY`      | —                                                                |
| `SUPABASE_STORAGE_ENDPOINT`            | `https://xxxx.supabase.co/storage/v1/s3` | Supabase Dashboard → Storage → S3                                |
| `S3_ACCESS_KEY_ID`                     | clé S3                                   | Supabase Dashboard → Storage → S3 Access Keys                    |
| `S3_SECRET_ACCESS_KEY`                 | secret S3                                | même écran                                                       |

Les variables Resend, VAPID, Logtail peuvent rester vides pour le dev local.
Voir [ENV.md](ENV.md) pour le détail complet de chaque variable.

---

## Étape 3 — Installer les dépendances

```bash
pnpm install
```

---

## Étape 4 — Appliquer les migrations et seeder

```bash
# Appliquer les migrations Payload vers Supabase
pnpm payload:migrate

# Créer le super-admin et les 5 paroisses
pnpm seed
pnpm seed:paroisses
```

Le seed affiche dans le terminal l'email et le mot de passe du super-admin.
**Notez-les** — ils ne seront pas réaffichés.

---

## Étape 5 — Lancer le serveur de développement

```bash
pnpm dev
```

- App frontend : [http://localhost:3000](http://localhost:3000)
- Admin Payload : [http://localhost:3000/admin](http://localhost:3000/admin)

---

## Étape 6 — Vérifier que tout fonctionne

```bash
# TypeScript sans erreur
pnpm typecheck

# Linting sans erreur
pnpm lint

# Tests unitaires passent
pnpm test
```

Si une commande échoue, voir la section [Résolution de problèmes](#résolution-de-problèmes) ci-dessous.

---

## Étape 7 — Premier commit

```bash
# Créer une branche pour votre feature
git checkout -b feat/1-XX-titre-de-la-story

# Faire vos modifications
# ...

# Vérifier avant de committer
pnpm lint && pnpm typecheck && pnpm test

# Committer
git add fichier1 fichier2
git commit -m "feat(scope): description courte"

# Pousser
git push -u origin feat/1-XX-titre-de-la-story
```

---

## Étape 8 — Ouvrir une Pull Request

1. Aller sur le dépôt GitHub
2. Cliquer "Compare & pull request"
3. Titrer la PR de manière descriptive (`feat(story-1.XX): titre de la story`)
4. Décrire les changements dans le corps
5. Attendre que les checks CI passent (lint + typecheck + tests)
6. Demander une review à Samy

---

## Outils recommandés (VSCode)

Extensions à installer :

| Extension                 | Pourquoi                              |
| ------------------------- | ------------------------------------- |
| ESLint                    | Erreurs de lint en temps réel         |
| Prettier                  | Formatage automatique à la sauvegarde |
| Tailwind CSS IntelliSense | Autocomplétion des classes Tailwind   |
| TypeScript (inclus)       | Erreurs TypeScript dans l'éditeur     |
| GitLens                   | Historique git inline                 |

Réglage recommandé dans `.vscode/settings.json` :

```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": "explicit"
  }
}
```

---

## Glossaire technique

| Terme                  | Définition                                                                                                                             |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| **Payload CMS**        | CMS headless embarqué dans Next.js. Gère les collections de données (Paroisses, Annonces, etc.). Admin sur `/admin`.                   |
| **Lexical**            | Éditeur rich-text utilisé par Payload. Rend du JSON structuré, pas du HTML brut.                                                       |
| **Supabase RLS**       | Row-Level Security — règles de sécurité au niveau des lignes PostgreSQL. Payload gère ses propres ACL, mais Supabase Auth utilise RLS. |
| **Server Component**   | Composant React rendu côté serveur — pas de bundle JS client, pas de `useState`. Default dans Next.js App Router.                      |
| **Client Component**   | Composant avec `'use client'` — a accès au DOM, useState, useEffect. À utiliser uniquement quand nécessaire.                           |
| **Cloudflare Workers** | Environnement d'exécution des API Routes en production. Subset de Node.js — certaines APIs Node ne sont pas disponibles.               |
| **Session Pooler**     | Connexion PostgreSQL via PgBouncer en mode session. Utilisé pour les migrations DDL (dev/CI). Port 5432.                               |
| **Transaction Pooler** | Connexion PostgreSQL via PgBouncer en mode transaction. Utilisé pour le runtime serverless. Port 6543.                                 |
| **PWA**                | Progressive Web App — l'app peut être installée sur l'écran d'accueil mobile et fonctionne hors-ligne.                                 |
| **Service Worker**     | Script JS qui tourne en background pour le cache offline et les notifications push.                                                    |
| **VAPID**              | Voluntary Application Server Identification — standard pour authentifier les serveurs push Web Push.                                   |
| **ADR**                | Architecture Decision Record — document court qui capture une décision architecturale et son contexte.                                 |
| **Sprint BMad**        | Outil de planification et suivi des stories utilisé dans ce projet. Stories dans `_bmad-output/`.                                      |

---

## Structure du projet (guide rapide)

```
app/(frontend)/     → Routes publiques de l'app
app/(payload)/      → Admin Payload (ne pas modifier directement)
app/api/            → API Routes Next.js
collections/        → Définitions des collections Payload (schéma DB)
components/         → Composants React réutilisables
lib/                → Helpers, clients, hooks — logique métier
docs/               → Documentation technique et runbooks
scripts/            → Scripts de seed et migration
tests/              → Tests unitaires, intégration, E2E
```

---

## Résolution de problèmes

### `pnpm install` échoue

Vérifier la version de Node : `node -v`. Doit être ≥ 20.

### `pnpm payload:migrate` échoue avec "connection refused"

La variable `DATABASE_URL` dans `.env.local` est incorrecte ou vide.
Vérifier qu'elle pointe vers le Session Pooler Supabase (port 5432).

### `pnpm dev` échoue avec "PAYLOAD_SECRET not set"

Le `.env.local` n'existe pas ou la variable est vide. Générer : `openssl rand -hex 32`.

### Les tests E2E échouent en local

Vérifier que le serveur de dev tourne (`pnpm dev`) avant de lancer `pnpm test:e2e`.
Ou utiliser `pnpm build && pnpm start` pour un environnement stable.

### "Module not found" après un pull

Lancer `pnpm install` pour mettre à jour les dépendances.

---

## Liens vers la documentation interne

- [README.md](README.md) — Vue d'ensemble et commandes
- [ENV.md](ENV.md) — Variables d'environnement
- [CONTRIBUTING.md](CONTRIBUTING.md) — Comment contribuer
- [ARCHITECTURE_DECISIONS.md](ARCHITECTURE_DECISIONS.md) — Décisions techniques
- [docs/README.md](docs/README.md) — Index de la documentation
- [docs/testing.md](docs/testing.md) — Guide de tests
- [docs/runbooks/cicd.md](docs/runbooks/cicd.md) — CI/CD
- [.claude/CLAUDE.md](.claude/CLAUDE.md) — Conventions de code (référence principale)
