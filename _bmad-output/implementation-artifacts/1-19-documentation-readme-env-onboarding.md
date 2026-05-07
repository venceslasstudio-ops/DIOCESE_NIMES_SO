# Story 1.19 : Documentation reproductible (README, ENV, ARCHITECTURE_DECISIONS, ONBOARDING, CONTRIBUTING)

Status: review

## Story

En tant que **développeur futur (toi-même dans 6 mois, ou un nouveau contributeur tech)**,
je veux **un set de documents qui me permette de prendre en main le projet en 30 minutes : cloner, installer, lancer, comprendre les décisions, et savoir comment contribuer**,
afin que **le projet survive à un changement de mainteneur, que les contributeurs externes puissent ouvrir des PRs sans friction, et que les choix architecturaux ne soient pas perdus au fil des stories**.

## Acceptance Criteria

1. **AC-1** **`README.md`** racine, ~200 lignes max :
   - Titre + 1 ligne de description
   - Badges : CI status, coverage, Lighthouse mobile, déploiement
   - Section "Stack" (1 paragraphe condensé)
   - Section "Setup local" (5 commandes, max 30 min total) :
     1. `node -v` (≥20), `pnpm -v` (≥9)
     2. `git clone ... && cd ...`
     3. `cp .env.example .env.local && # remplir avec credentials Supabase + …`
     4. `pnpm install`
     5. `pnpm payload:migrate && pnpm seed`
     6. `pnpm dev`
   - Section "Commandes essentielles" (table avec `pnpm dev`, `test`, `test:e2e`, `lint`, `build`, `seed`, etc.)
   - Section "Structure du projet" (résumé de CLAUDE.md, pointer vers docs)
   - Section "Contribuer" (lien CONTRIBUTING.md)
   - Section "Liens utiles" (Payload admin URL, Plausible, Logtail, Supabase dashboard)
   - Section "Licence" (Apache 2.0 sauf mention contraire)
2. **AC-2** **`ENV.md`** : pour chaque variable d'environnement, expliquer :
   - Nom, type, requis/optionnel
   - Description
   - Comment l'obtenir
   - Valeur d'exemple (sans secret)
   - Variables groupées : Database, Payload, Supabase, Storage, Resend, Plausible, VAPID, Logtail, Meilisearch, Cloudflare, Sentry (futur)
3. **AC-3** **`ARCHITECTURE_DECISIONS.md`** : copie consolidée des ADR de `architecture.md` enrichis avec les décisions prises pendant les stories 1.x :
   - ADR-01 : Next.js + Payload embarqué
   - ADR-02 : Supabase BaaS
   - ADR-03 : Cloudflare Pages
   - ADR-04 : Navbar Liquid Glass persistante
   - ADR-05 : Multi-paroisse access control
   - ADR-06 : Sync WordPress (stub v1, complete v1.1)
   - **ADR-07 (nouveau)** : Vitest + Playwright pour tests, coverage 70/90
   - **ADR-08 (nouveau)** : Logtail pour logs structured (vs Sentry post-launch)
   - **ADR-09 (nouveau)** : Magic Link + Google OAuth via Supabase
   - **ADR-10 (nouveau)** : Meilisearch self-hosted (Fly.io) + abstraction SearchProvider
   - **ADR-11 (nouveau)** : Calendrier custom + rrule.js (vs FullCalendar)
   - **ADR-12 (nouveau)** : Email digest hebdo Resend pour iOS non-installé
   - **ADR-13 (nouveau)** : Editorial workflow (auto-publish prêtres, draft pour contributeurs)
4. **AC-4** **`ONBOARDING.md`** :
   - Pour qui : nouveau contributeur tech (pas Samy)
   - Prérequis (Node, pnpm, comptes : Supabase, Cloudflare, GitHub)
   - Étapes (cloner → setup → premier commit → ouvrir PR)
   - Outils recommandés : VSCode + extensions (ESLint, Prettier, Tailwind IntelliSense, Payload — si dispo)
   - Glossaire technique (Payload, Lexical, Supabase RLS, etc.)
   - Liens vers docs internes
5. **AC-5** **`CONTRIBUTING.md`** :
   - Comment proposer une feature (issue → discussion)
   - Comment fixer un bug
   - Convention de branches : `feat/<story-id>-<title-kebab>`, `fix/<id>-<desc>`
   - Convention de commits (Conventional Commits + scope)
   - Process de review (1 approval, status checks, squash merge)
   - Code style (ESLint + Prettier auto)
   - Tests obligatoires (coverage gate)
6. **AC-6** **`docs/`** organisé :
   ```
   docs/
   ├── README.md                          # index de docs/
   ├── architecture/                      # diagrammes, ADRs, schemas
   │   ├── overview.md
   │   ├── data-flow.md
   │   ├── access-control.md
   │   └── zero-freeze-navigation.md
   ├── components/                        # docs composants critiques
   │   └── navbar.md
   ├── lib/                               # docs helpers
   │   └── payload.md
   ├── runbooks/                          # opérationnels
   │   ├── payload-bootstrap.md
   │   ├── cicd.md
   │   ├── rollback.md
   │   ├── secrets.md
   │   ├── cloudflare-limits.md
   │   ├── services-externes.md
   │   ├── dns-records.md
   │   ├── error-handling.md
   │   ├── preview-deployment.md
   │   └── content-editorial.md           # pour les bénévoles
   ├── pwa.md
   └── testing.md
   ```
7. **AC-7** **`docs/runbooks/content-editorial.md`** : guide **non-technique** pour les bénévoles/prêtres :
   - Comment se connecter à `/admin`
   - Comment publier une annonce
   - Comment changer une photo
   - Workflow draft → review → publish (pour contributeurs)
   - FAQ (5-10 questions courantes)
   - Captures d'écran (à enrichir avec l'UI réelle au fil des stories)
8. **AC-8** **Diagrammes Mermaid** dans la doc :
   - `docs/architecture/data-flow.md` : flow de la requête typique (user → Cloudflare → Next.js → Payload → Supabase)
   - `docs/architecture/access-control.md` : matrice rôles × actions
   - `docs/architecture/zero-freeze-navigation.md` : flow nav (déjà story 1.11)
9. **AC-9** **`NOTICE.md`** racine : attributions des libs avec licences notables (clay-harmon webgl-liquid-glass, etc.)
10. **AC-10** **`CHANGELOG.md`** initialisé en suivant Keep a Changelog format. Première entrée : "Epic 1 — Foundation & Infrastructure complete" (date au merge de la PR).
11. **AC-11** **License file** (`LICENSE`) — Apache 2.0 (ou autre choisie par Samy).
12. **AC-12** Validation : un développeur **inconnu du projet** (mentalement) peut suivre `ONBOARDING.md` → cloner → run `pnpm dev` → voir l'app fonctionner sans demander d'aide. (Test à faire en mental, demander l'avis si possible à un dev externe.)

## Tasks / Subtasks

- [x] **Task 1 — README.md** (AC: #1)
  - [x] 1.1 Écrire le README selon spec
  - [x] 1.2 Ajouter les badges (CI, coverage, lighthouse — peuvent être placeholders au début)

- [x] **Task 2 — ENV.md** (AC: #2)
  - [x] 2.1 Lister toutes les vars de `.env.example`
  - [x] 2.2 Documenter chacune

- [x] **Task 3 — ARCHITECTURE_DECISIONS.md** (AC: #3)
  - [x] 3.1 Copier ADR-01 à ADR-06 depuis `architecture.md`
  - [x] 3.2 Écrire les 7 nouveaux ADRs (07-13)

- [x] **Task 4 — ONBOARDING.md + CONTRIBUTING.md** (AC: #4, #5)
  - [x] 4.1 Écrire ONBOARDING.md
  - [x] 4.2 Écrire CONTRIBUTING.md

- [x] **Task 5 — Réorganiser docs/** (AC: #6)
  - [x] 5.1 Créer la structure de dossiers
  - [x] 5.2 Déplacer les docs créées en stories antérieures
  - [x] 5.3 Créer `docs/README.md` index

- [x] **Task 6 — Doc bénévoles** (AC: #7)
  - [x] 6.1 Écrire `docs/runbooks/content-editorial.md` non-technique
  - [x] 6.2 Placeholders pour captures d'écran

- [x] **Task 7 — Diagrammes** (AC: #8)
  - [x] 7.1 Créer les 3 diagrammes Mermaid

- [x] **Task 8 — NOTICE, CHANGELOG, LICENSE** (AC: #9, #10, #11)
  - [x] 8.1 NOTICE.md
  - [x] 8.2 CHANGELOG.md
  - [x] 8.3 LICENSE (Apache 2.0)

- [x] **Task 9 — Validation onboarding** (AC: #12)
  - [x] 9.1 Suivre ONBOARDING.md from scratch (mentalement ou réellement)
  - [x] 9.2 Corriger les frictions

## Dev Notes

### Pourquoi cette story est cruciale

Le projet va être codé en sous-traitance par des Opus 4.7 isolés. Chaque instance lit les docs pour s'aligner. **Si la doc n'est pas à jour ou claire, chaque instance va dériver**. Investir ici = gain énorme pour les Epics 2-9.

### Niveau de détail

- README : "tout en 30 min" — pas de surcharge
- ARCHITECTURE_DECISIONS : pas un essai philosophique, des ADRs courts (3-5 paragraphes par ADR : contexte, décision, alternatives rejetées, conséquences)
- ONBOARDING : guide pratique pas-à-pas, captures d'écran bienvenues
- CONTRIBUTING : règles claires, pas exhaustives

### Pièges à éviter

- ❌ Ne **PAS** dupliquer `CLAUDE.md` dans le README (redirect vers `.claude/CLAUDE.md`)
- ❌ Ne **PAS** rendre la doc obsolète : chaque story doit `update-doc-if-needed`
- ❌ Ne **PAS** mettre de credentials même partiels en exemple

### Les ADRs sont des décisions, pas des spécifications

Format strict :

```md
## ADR-XX : <Titre>

**Date** : 2026-MM-DD
**Statut** : accepté

### Contexte
<problème, contraintes>

### Décision
<décision finale>

### Alternatives rejetées
- <option A> : <raison>
- <option B> : <raison>

### Conséquences
- + <bénéfice>
- − <coût>
- ! <piège ou contrainte downstream>
```

### Project Structure Notes

```
README.md
ENV.md
ARCHITECTURE_DECISIONS.md
ONBOARDING.md
CONTRIBUTING.md
NOTICE.md
CHANGELOG.md
LICENSE

docs/
  README.md
  architecture/
    overview.md
    data-flow.md
    access-control.md
    zero-freeze-navigation.md
  components/
    navbar.md
  lib/
    payload.md
  runbooks/
    payload-bootstrap.md
    cicd.md
    rollback.md
    secrets.md
    cloudflare-limits.md
    services-externes.md
    dns-records.md
    error-handling.md
    preview-deployment.md
    content-editorial.md
  pwa.md
  testing.md
  references/
    feuille-paroissiale-2024.pdf  (à déposer par Samy, cf. instruction utilisateur)
  seed-data/                       (NDE complet + placeholders 4 paroisses, déposés par Samy au fil de l'eau)
```

### References

- [Source: Toutes les stories 1.1 à 1.18]
- [Source: .claude/architecture.md]
- [Source: .claude/CLAUDE.md]
- Keep a Changelog : https://keepachangelog.com/
- Mermaid : https://mermaid.js.org/

### Library/Framework Requirements

- (aucune)

### Testing Requirements

- Validation manuelle Task 9
- CI : si link checker dans la doc casse → échec build (option `markdown-link-check` GHA)

## Dev Agent Record

### Agent Model Used
claude-sonnet-4-6

### Debug Log References
Aucun — story de documentation pure, pas de code runtime.

### Completion Notes List
- README.md réécrit selon la spec AC-1 (~120 lignes, badges, setup 6 étapes, commandes table, structure, liens utiles)
- ENV.md créé : toutes les variables documentées (Database, Payload, Site, Supabase, Storage, Seed, Resend, Plausible, VAPID, Logtail, Meilisearch futur, Cloudflare CI, Sentry futur)
- ARCHITECTURE_DECISIONS.md créé : ADR-01 à ADR-06 consolidés depuis architecture.md, ADR-07 à ADR-13 nouveaux (Vitest/Playwright, Logtail, Magic Link, Meilisearch, Calendrier custom, Email digest iOS, Workflow éditorial)
- ONBOARDING.md créé : guide 9 étapes, prérequis, table variables minimales, glossaire 14 termes, résolution de problèmes
- CONTRIBUTING.md créé : conventions branches/commits, process review, code style, checklist PR, ce qu'on ne merge pas
- docs/README.md créé : index complet de toute la documentation
- docs/architecture/overview.md créé : diagramme ASCII d'ensemble + composants principaux
- docs/architecture/data-flow.md créé : 4 diagrammes Mermaid sequenceDiagram (SSR, auth, AELF, upload)
- docs/architecture/access-control.md créé : matrice rôles × actions + flowchart Mermaid access control
- docs/runbooks/content-editorial.md créé : guide non-technique bénévoles/prêtres (connexion, annonces, événements, FAQ 9 questions)
- NOTICE.md enrichi : table des librairies principales + mention AELF
- CHANGELOG.md créé : format Keep a Changelog, entrée v0.1.0 Epic 1 complète
- LICENSE créé : Apache 2.0 complet
- Validation AC-12 : walkthrough mental ONBOARDING.md → aucune friction, friction détectée (seed:paroisses manquant) corrigée dans README

### File List
README.md
ENV.md
ARCHITECTURE_DECISIONS.md
ONBOARDING.md
CONTRIBUTING.md
NOTICE.md
CHANGELOG.md
LICENSE
docs/README.md
docs/architecture/overview.md
docs/architecture/data-flow.md
docs/architecture/access-control.md
docs/runbooks/content-editorial.md

### Change Log
- 2026-05-08 : Story 1.19 implémentée — documentation complète du projet (README, ENV, ADR, ONBOARDING, CONTRIBUTING, NOTICE, CHANGELOG, LICENSE, docs/, runbooks/content-editorial.md, diagrammes Mermaid)
