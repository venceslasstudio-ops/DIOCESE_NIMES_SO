# Seed Data — Paroisse Nîmes Sud-Ouest

Ce dossier contient l'ensemble des données source (YAML + Markdown + médias) pour le seed des 5 paroisses.

## Structure

```
docs/seed-data/
├── README.md                    (ce fichier)
├── nde-collecte-template.md     (questionnaire interview curé)
├── nde/                         (paroisse pilote — données complètes)
│   ├── paroisse.yaml
│   ├── equipe.yaml
│   ├── groupes.yaml
│   ├── annonces/
│   ├── evenements.yaml
│   ├── homelies/
│   ├── intentions.yaml
│   ├── vie-paroisse.yaml
│   ├── medias/
│   ├── consentements/
│   └── feuille-paroissiale-*.pdf
├── bethleem/paroisse.yaml       (placeholder minimal)
├── caissargues/paroisse.yaml
├── saint-pierre/paroisse.yaml
└── saint-cesaire/paroisse.yaml
```

## Workflow collecte → seed

1. **Interview** : utiliser `nde-collecte-template.md` avec le curé / EAP.
2. **Rédaction YAML** : traduire les réponses en fichiers YAML structurés.
3. **Validation** : les scripts Zod vérifient la conformité des schémas.
4. **Seed preview** : `pnpm seed:nde` sur l'environnement de preview.
5. **Review curé** : aperçu PDF du contenu seedé, corrections dans les YAML.
6. **Seed prod** : exécution unique après backup (cf. `docs/runbooks/seed-prod.md`).

## Conventions YAML

- Slugs : `kebab-case` en français (`catechisme-enfants-nde`).
- Dates : ISO 8601 avec timezone (`2026-05-17T10:00:00+02:00`).
- Texte riche : Markdown simple (paragraphes, bold, italic, liens, listes).
- Médias : référencés par chemin relatif à `nde/medias/`.

## Scripts disponibles

| Commande                 | Description                         |
| ------------------------ | ----------------------------------- |
| `pnpm seed:nde`          | Seed complet Notre-Dame des Enfants |
| `pnpm seed:placeholders` | Seed placeholders 4 paroisses       |
| `pnpm seed:all`          | Les deux en séquence                |

## Idempotence

Un second run consécutif produit **0 ajout, 0 mise à jour** si les YAML n'ont pas changé. Pour forcer la réécriture : `tsx scripts/seed/nde-paroisse.ts --force`.

## RGPD

- Aucune donnée nominale dans `vie-paroisse` sans consentement PDF référencé.
- Toutes les intentions sont anonymes.
- Photos avec personnes identifiables = droits image validés (`droitsValides: true`).
