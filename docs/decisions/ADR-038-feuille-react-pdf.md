# ADR-038 : Pourquoi `@react-pdf/renderer` et pas Puppeteer / Playwright PDF

## Contexte

Story 8.1 — Génération automatique de la feuille paroissiale hebdomadaire en PDF.
Besoin : produire un PDF A4 N&B moderne, déterministe, imprimable, à partir de données structurées.

## Options considérées

| Critère                    | `@react-pdf/renderer`  | Puppeteer / Playwright    |
| -------------------------- | ---------------------- | ------------------------- |
| Dépendance Chromium        | Non (renderer pur)     | Oui (~ 280 MB)            |
| Runtime Cloudflare Workers | Non                    | Non                       |
| Runtime Node.js            | Oui                    | Oui                       |
| Déterminisme byte-à-byte   | Oui (inputs figés)     | Non (timestamps internes) |
| Contrôle typographique     | Excellent (StyleSheet) | CSS complet               |
| Taille bundle / deps       | ~ 2 MB                 | ~ 280 MB                  |
| Temps de génération        | ~ 200 ms               | ~ 2-5 s                   |
| Maintenance                | Active                 | Active                    |

## Décision

**`@react-pdf/renderer` est retenu.**

## Justification

1. **Pas de Chromium nécessaire** : incompatible avec l'environnement cible (Cloudflare Workers / Node.js léger). Puppeteer = ~ 280 MB de binaire, inacceptable pour le runtime.
2. **Sortie déterministe** : Puppeteer/Playwright injectent des timestamps et metadata non maîtrisés dans le PDF, rendant impossible la génération idempotente requise par le cache ETag (story 8.3).
3. **Excellent contrôle typographique** : la DA N&B sobre (EB Garamond + Inter, filets 0.5 pt, grille 2 colonnes) est entièrement programmable via StyleSheet.
4. **Taille raisonnable** : ~ 2 MB de dépendances vs 280 MB.

## Tradeoffs acceptés

- **Layout CSS limité** : pas de flex auto-grow complexe, pas de grid CSS. Acceptable pour une mise en page A4 N&B sobre et rigide.
- **Pas de CSS complet** : certaines propriétés typographiques avancées ne sont pas disponibles. Contourné par un design minimaliste.
- **React 19 compatibilité** : `@react-pdf/renderer` v4.5.1 a des conflits de types avec React 19. Atténué par `// @ts-nocheck` sur les fichiers concernés (le code est correct à l'exécution).

## Conséquences

- La génération est **obligatoirement Node.js** (pas de Workers).
- L'endpoint HTTP (story 8.3) doit tourner sur `runtime = 'nodejs'` ou servir un fichier pré-généré depuis Supabase Storage.
- Le hook de régénération (story 8.2) s'exécute côté Node (Payload CMS tourne sur Node).
