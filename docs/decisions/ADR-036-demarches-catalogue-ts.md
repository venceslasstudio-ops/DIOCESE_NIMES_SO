# ADR-036 — Catalogue des démarches en const TypeScript (vs collection Payload)

- **Date** : 2026-05-12
- **Statut** : Accepté
- **Story** : 7.7 (Hub `/demarches`)
- **Contexte** : Epic 7 (SEO + pages publiques)

## Décision

Le catalogue des 8 démarches catholiques (`bapteme`, `premiere-communion`,
`profession-de-foi`, `confirmation`, `confession`, `mariage`, `obseques`,
`premiere-fois`) est défini dans **un fichier TypeScript statique**
(`lib/demarches/catalog.ts`), validé par Zod, plutôt que dans une collection
Payload CMS.

Toute modification du contenu :

1. modifie ce fichier,
2. incrémente la const `DEMARCHES_VERSION`,
3. passe par une revue de code en pull request.

## Contexte

Le hub `/demarches` doit présenter 8 démarches sacramentelles ou pastorales
avec, pour chacune, un résumé, des pré-requis, un parcours en étapes, des
documents requis, des liens, et une FAQ structurée. La page doit aussi
émettre un schéma `FAQPage` valide.

Deux options ont été considérées :

| Option                                  | Avantages                                                                                                                                                                            | Inconvénients                                                                                                                                                                       |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A. Collection Payload (`Demarches`)** | UI admin, édition sans déploiement, prévisualisation Lexical.                                                                                                                        | Schéma Lexical à modéliser, migrations DB, hooks `revalidate`, risques d’incohérence éditoriale, surface XSS plus large, complexité injustifiée pour 8 entrées extrêmement stables. |
| **B. Const TS validée Zod (retenue)**   | Traçabilité git native (history + blame + PR), revue éditoriale automatique avant merge, performance maximale (tree-shake, zéro DB hit), pas de migration, tests unitaires triviaux. | Modification = redéploiement, pas d’UI admin.                                                                                                                                       |

## Justification

1. **Stabilité éditoriale extrême** : les sacrements de l’Église ne changent
   pas. Le contenu sera relu et amélioré, pas recréé.
2. **Volume négligeable** : 8 entrées totales, et la story 7.8 (sous-pages
   détail) consomme la même source. Une collection Payload obligerait à
   modéliser un sous-schéma Lexical complexe pour `parcours`, `prerequis`,
   `schemaFaq` — pour 8 documents.
3. **Exigence pastorale** : chaque édition de contenu doit passer par une
   revue (prêtre référent EAP). Git + PR offre nativement cette traçabilité ;
   Payload nécessiterait un workflow draft/publish + un audit log explicite.
4. **Validation forte** : Zod (`lib/demarches/schema.ts`) garantit qu’aucune
   démarche invalide ne peut être mergée — détection au build, pas en prod.
5. **Performance** : `import { DEMARCHES }` côté serveur, zéro round-trip
   Payload/Supabase pour cette page très consultée.

## Conséquences

- Les modifications de contenu nécessitent un déploiement Cloudflare Pages
  (~1 minute) — acceptable pour ce contenu non temps-réel.
- Pas d’UI d’admin pour les non-dev. Si dans le futur un prêtre veut éditer
  sans dev, on bascule vers Payload — la migration sera mécanique
  (parser un fichier TS, créer une collection).
- Les overrides paroisse-spécifiques (`paroisseSpecifique` dans le type)
  restent dans la même const : pas de jointure cross-collection.
- Les contacts (téléphone, e-mail) sont **lus en runtime** depuis la
  collection `Paroisses` et le global `Settings` — ils ne sont pas hardcodés
  dans le catalogue.

## Critères de réévaluation

Bascule vers une collection Payload si **un** des critères suivants
devient vrai :

- L’équipe EAP veut éditer le contenu hors PR (cycle d’édition < semaine).
- Le catalogue dépasse ~25 entrées (très improbable — pas d’autres sacrements).
- On ajoute une couche i18n multi-langues (refactor non trivial dans un fichier statique).

## Liens

- Story 7.7 — `_bmad-output/implementation-artifacts/7-7-demarches-catholiques-hub.md`
- Story 7.8 — sous-pages détail démarches (consommatrice du catalogue)
- Doc architecture — `docs/architecture/demarches.md`
- ADR-034 (db.push false) — cohérence : ne pas modifier le schéma DB à la légère.
