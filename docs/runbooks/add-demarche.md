# Runbook — Ajouter une 9ᵉ démarche catholique

**Quand l'utiliser** : ouverture d'un parcours pastoral non couvert par les 8 démarches du catalogue v1 (ex: confirmation adulte, accompagnement deuil long, etc.).

## Le catalogue est en code, pas en DB

À ce jour (mai 2026), le catalogue des démarches vit dans `lib/demarches/catalog.ts` (TypeScript constant `DEMARCHES`). Choix retenu : ces contenus sont **éditoriaux et rares**, ils ne justifient pas une collection Payload (le ROI complexité/agilité est mauvais pour < 20 entrées).

Toute modification = PR + relecture pastorale + bump version + redeploy.

## Étapes (~1 jour incluant rédaction pastorale)

1. **Rédaction (collaboratif prêtre référent + dev)** :
   - Brief : nom, public visé, ton, prérequis, durée typique, contact paroisse vs EAP vs urgence.
   - Rédiger les textes (titre, sous-titre, intro, parcours, FAQ courte) **avec relecture pastorale obligatoire** avant merge.
2. **Code — ajouter au catalogue** : éditer `lib/demarches/catalog.ts`. Respecter strictement le schéma Zod `DemarcheSchema` (cf. `lib/demarches/schema.ts`). Le test `tests/unit/lib/demarches/catalog.test.ts` doit passer (slugs uniques, pas de prix chiffré, etc.).
3. **Icône SVG** : ajouter dans `components/demarches/demarche-icon.tsx` (32×32, inline, sans dépendance externe).
4. **Démarches connexes** : éditer `lib/demarches/related-demarches.ts` pour intégrer le nouveau slug dans les mappings adjacents. **Vérifier l'anti-loop** (test `related-demarches.test.ts` couvre déjà la non-auto-suggestion).
5. **Page détail** : `generateStaticParams()` dans `app/(frontend)/demarches/[slug]/page.tsx` itère sur `DEMARCHES.map((d) => d.slug)` — pas de changement code.
6. **Sitemap** : `lib/sitemap/get-demarches.ts` (si existant) doit aussi lire `DEMARCHES`. Sinon, ajouter `static` entry dans `lib/sitemap/get-static.ts`.
7. **Bump version** : incrémenter `CATALOG_VERSION` (en haut de `catalog.ts`) — ex `1.0` → `1.1`. Sert d'auditing.
8. **Tests** : `pnpm test` (couvre validation + structure) puis `pnpm e2e -- --grep demarches`.
9. **Snapshot Schema.org FAQPage** : si la démarche a > 3 FAQ, vérifier que la FAQ globale `/demarches` reste ≤ 50 items (cf. AC-7 story 7.7).
10. **Relecture pastorale finale** : avant deploy prod, envoyer un export markdown (`pnpm export:demarches-md`) au prêtre référent, archiver la validation dans `docs/pastorale/demarches-validation-vX.md`.

## Points de vigilance

- **Catalogue limité dans le temps** : si on dépasse ~20 démarches, basculer en collection Payload (ADR à rédiger).
- **Pas de prix chiffré** : le schéma Zod refuse les `€`, `EUR`, chiffres seuls dans les textes — l'Église accueille gratuitement, on parle d'offrande libre.
- **Ton tutoiement** : v1 a fait le choix du tutoiement (proximité, ton accueillant). Maintenir la cohérence.
- **Slug stable** : ne pas renommer un slug après publication (impact SEO + liens externes).
