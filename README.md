# Paroisse Nîmes Sud-Ouest

![CI](https://github.com/venceslas-studio/DIOCESE_NIMES_SO_PLATEFORME/actions/workflows/ci.yml/badge.svg)
![Coverage](https://img.shields.io/badge/coverage-97%25-brightgreen)

Webapp PWA communautaire pour les 5 paroisses de l'ensemble Nîmes Sud-Ouest
(Bethléem, Notre-Dame des Enfants, Caissargues, Saint-Pierre, Saint-Césaire).
Sous-projet du diocèse de Nîmes (nimes-catholique.fr).

Domaine cible : **nimes-sud.catholique.fr** (sous-domaine pas encore actif).

## Stack

- Next.js 15 (App Router) · TypeScript strict
- Payload CMS v3 (embarqué, route `/admin`)
- Supabase (Postgres + Auth + Storage)
- Tailwind CSS 4 + shadcn/ui
- Cloudflare Pages (`@cloudflare/next-on-pages`)
- Plausible · Resend · Web Push

## Prérequis

- **Node 20+** et **pnpm 9+** (le projet refuse npm/yarn via `engine-strict`)

## Démarrage

```bash
pnpm install
pnpm dev      # http://localhost:3000
pnpm build    # build de production
```

## Workflow BMad

Toute la planification (PRD, architecture, epics, stories) vit dans `_bmad/`
et `_bmad-output/`. Voir `_bmad/bmm/config.yaml`.

## Documentation projet

- `.claude/CLAUDE.md` — conventions de code et structure
- `.claude/project-context.md` — contexte métier paroissial
- `_bmad-output/planning-artifacts/` — PRD, architecture, epics
