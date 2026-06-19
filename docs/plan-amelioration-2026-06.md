# Plan d'amélioration — juin 2026

> Exploration + exécution autonome, 2026-06-19. Branche `feat/rework-design-inspiration`.
> Objectif : rapprocher la webapp de ses objectifs déclarés (fiabilité, sécurité,
> perf, complétude fonctionnelle) après la mise en ligne Vercel.

## Constat de cadrage

Le produit est ~90-95 % complet et **déjà en ligne** (prod Vercel : santé `200`,
DB ~85 ms). L'audit personas du 2026-06-13 est **entièrement soldé** (C1-C4 +
M1-M10). La frontière s'était déplacée vers la **fiabilité serverless**, la
**sécurité d'exploitation** et un état **à moitié migré Cloudflare → Vercel**.

## Ce qui a été fait (commits)

| #            | Sujet                                                                                                                                                                                                                                                       | Commit    | Objectif servi |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | -------------- |
| P0.1         | **Rate limiter réel** Upstash Redis (REST, Edge-safe). `checkKVRateLimit()` était un no-op dans ~80 routes/actions. Store partagé `lib/kv/store.ts`, fail-open.                                                                                             | `0e90c40` | Sécurité, RGPD |
| —            | Fix test pré-existant `profile/photo` (env node, `File.arrayBuffer` absent en jsdom).                                                                                                                                                                       | `500ac4a` | Qualité        |
| P1.1/1.2/0.4 | **Migration runtime Cloudflare → Vercel** : idempotence, quota email, dédup, token annulation migrés sur le store KV (plus aucun import `@cloudflare/next-on-pages`). IP `x-forwarded-for`. Purge CDN morte retirée. `loading.tsx` sur 4 segments. ADR-067. | `170f674` | Fiabilité      |
| P1.3         | **Doc Vercel** : CLAUDE.md (règle rate-limit, pooler, validation env), ENV.md, checklist durcissement.                                                                                                                                                      | `65b292e` | Maintenabilité |
| P2.1         | **Recherche activée** par défaut (fallback Postgres `to_tsvector`, migration `search_tsv` déjà appliquée, 0 reindex).                                                                                                                                       | `33580ba` | Fonctionnel    |

Vérifs : `typecheck` ✓, `eslint` ✓, suite unit complète ✓ à chaque cap (hooks pre-commit).

## Évalué — aucun changement nécessaire

- **P2.4 compteur modération `contenus`** : le stub `contenus: 0` est **honnête** —
  la fonctionnalité de signalement des annonces/missions n'existe pas encore
  (`ContenusTab` = « à venir, stories 4.x »). Inventer un compteur serait faux.
- **P3.2 gates CI** : cross-browser (`e2e-full` sur tag) et **Lighthouse** (PR +
  daily) **existent déjà**. Seule la régression visuelle n'est pas en CI.

## Différé — nécessite une ressource externe ou une décision

| Sujet                                                                          | Pourquoi différé                                                                                                                            | Où                                          |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| **Provisionner Upstash KV**                                                    | Dashboard Vercel/Upstash. Rate limiting inactif tant que non fait (code prêt, fail-open).                                                   | `docs/ops/vercel-hardening-checklist.md` §1 |
| **Retirer `SKIP_ENV_VALIDATION` runtime + remplir RESEND/VAPID**               | Dashboard Vercel.                                                                                                                           | checklist §2                                |
| **Roter le token exposé**                                                      | Dashboards (scripts prêts dans `scripts/security/`).                                                                                        | checklist §3                                |
| **Contacts des 5 paroisses**                                                   | Saisie de contenu dans Payload `/admin`.                                                                                                    | checklist §5                                |
| **Cruft déploiement CF legacy** (`build:cf`, `preview.yml`, `production.yml`…) | Entrelacé avec 4 workflows CI qui déploient encore sur Cloudflare Pages. À nettoyer ensemble une fois le déploiement 100 % Vercel confirmé. | checklist §6                                |
| **P2.3 Intentions → champ paroisse**                                           | Migration DB **prod** (tout-ou-rien : la collection casse sans migration appliquée). Mutation de schéma prod non faite en autonomie.        | —                                           |
| **P3.1 Tests d'intégration en CI**                                             | `passWithNoTests` + `skipIf(!RUN_DB)` → besoin d'une DB de test provisionnée (Supabase branch / Postgres éphémère) + itérations CI.         | —                                           |
| **P3.2 Régression visuelle en CI**                                             | Baselines générées sur macOS → diffs garantis sur ubuntu CI. Nécessite des baselines générées en CI (itérations impossibles en aveugle).    | —                                           |
| **P4 Dark mode / palette liturgique**                                          | **Pause intentionnelle** du projet (badge « Bientôt »), pas un oubli.                                                                       | DESIGN.md                                   |

## Prochaines actions recommandées (ordre)

1. Provisionner Upstash + retirer `SKIP_ENV_VALIDATION` + roter le token (checklist §1-3) — **active la sécurité**.
2. Saisir les contacts paroisses (checklist §5).
3. Quand le déploiement est confirmé 100 % Vercel : nettoyer le pipeline CF legacy (checklist §6).
4. Décider P2.3 (migration intentions) en présence d'un go explicite pour la DB prod.
