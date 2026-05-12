# Démarches catholiques — Architecture

- **Story de référence** : 7.7 (hub) + 7.8 (sous-pages détail)
- **ADR associée** : [ADR-036](../decisions/ADR-036-demarches-catalogue-ts.md)
- **Route principale** : [`/demarches`](<../../app/(frontend)/demarches/page.tsx>)

## Objectif

Donner à chaque visiteur — pratiquant régulier, occasionnel, ou parfaitement
étranger à l'Église — un point d'entrée clair pour démarrer une démarche
sacramentelle ou pastorale, en moins de 60 secondes, sans jargon excluant.

## Vue d'ensemble

```
app/(frontend)/demarches/page.tsx                 ← hub (story 7.7)
app/(frontend)/demarches/[slug]/page.tsx          ← sous-pages détail (story 7.8)
       │
       ▼
lib/demarches/
  catalog.ts                                       ← const DEMARCHES (8 entrées)
  schema.ts                                        ← Zod schema (validation au démarrage)
  get-contact-for-paroisse.ts                      ← résolution tel/mail/label
  related-demarches.ts                             ← mapping connexions entre démarches
       │
       ▼
components/demarches/
  demarche-card.tsx                                ← card individuelle (server)
  demarche-icon.tsx                                ← 8 SVG inline
  orientation-quick-picker.tsx                     ← radio + scroll/focus (client)
  not-sure-block.tsx                               ← bloc "Tu ne trouves pas ?"
  demarche-hero.tsx                                ← hero détail (icône + couleur)
  demarche-timeline.tsx                            ← parcours pas-à-pas (ol sémantique)
  demarche-cta.tsx                                 ← CTA principal (4 variants)
  parish-selector-mini.tsx                         ← sélecteur compact paroisse
  related-demarches.tsx                            ← suggestions connexes
  urgent-banner.tsx                                ← encart urgence obsèques (sticky mobile)
components/ui/
  faq-accordion.tsx                                ← FAQ Radix-like maison (client)
```

## Structure du catalogue

Le catalogue est typé via `Demarche` (`lib/demarches/schema.ts`). Chaque
entrée définit :

| Champ                  | Type                                                         | Rôle                               |
| ---------------------- | ------------------------------------------------------------ | ---------------------------------- |
| `slug`                 | `string` kebab-case                                          | URL `/demarches/<slug>` + lookup   |
| `titre`, `sousTitre`   | `string`                                                     | Affichage card + sous-page         |
| `icone`                | `DemarcheIcone`                                              | SVG inline (`<DemarcheIcon name>`) |
| `categorie`            | `'sacrement'` / `'pastoral'` / `'accueil'`                   | Schéma org                         |
| `audience`             | tableau d'audiences                                          | Chips visuels                      |
| `urgence`              | `'urgent'` / `'standard'`                                    | Badge rouge + tel direct           |
| `resume`               | `string`                                                     | Pitch 2-3 lignes                   |
| `prerequis`            | `string[]`                                                   | Bullets très courts                |
| `parcours`             | `{ etape; description }[]`                                   | 3-5 étapes                         |
| `quiContacter`         | `'pretre'` / `'eap'` / `'permanence'` / `'urgence-obseques'` | Résolution runtime des coords      |
| `delaiTypique`         | `string`                                                     | Affiché en bas de card             |
| `coutIndicatif`        | `string \| null`                                             | Toujours "offrande libre" ou null  |
| `documentsRequis`      | `string[]`                                                   | Liste pour sous-page               |
| `liensComplementaires` | `{ label; url; isExternal? }[]`                              | Liens externes/internes            |
| `schemaFaq`            | `{ question; reponse }[]`                                    | Q/R pour `FAQPage` JSON-LD         |
| `paroisseSpecifique?`  | `Partial<Demarche>` par slug paroisse                        | Overrides locaux                   |

### Politique éditoriale

> **Validation** : faire relire par un prêtre EAP en post-launch (story 9.x).

1. **Tutoiement assumé** — cohérent avec le reste de l'app.
2. **Pas de "tu dois", "il faut"** — préférer "tu peux", "il est possible de".
3. **Pas de jargon** — réconciliation et confession cohabitent, on explique.
4. **Offrande libre** : jamais de tarif chiffré pour un sacrement.
5. **Inclusivité accueil** — démarche `premiere-fois` indispensable pour les
   personnes qui n'ont jamais mis les pieds dans une église.

### Versioning

La const `DEMARCHES_VERSION` (`lib/demarches/catalog.ts`) doit être
**incrémentée** à chaque édition substantielle du catalogue. Format
`<majeur>.<mineur>` :

- **majeur** : ajout/suppression d'une démarche ou changement de structure.
- **mineur** : reformulation ou ajout d'étape/FAQ sur une démarche existante.

## Résolution du contact (`getContactForDemarche`)

Selon `quiContacter` :

| `quiContacter`     | Source primaire                                           | Fallback                |
| ------------------ | --------------------------------------------------------- | ----------------------- |
| `urgence-obseques` | `Settings.urgencyPhone` (toujours)                        | —                       |
| `pretre`, `eap`    | `Paroisse.telephone` / `.email` (si `?paroisse=` présent) | `Settings.urgencyPhone` |
| `permanence`       | `Paroisse.telephone` (si présent)                         | `Settings.urgencyPhone` |

Les coords téléphoniques et e-mail sont **sanitizées** avant émission
(`tel:` / `mailto:`) — voir `sanitizeTel` / `sanitizeEmail` (regex stricts).

## SEO

La page hub émet trois schémas JSON-LD via [`components/seo/json-ld.tsx`](../../components/seo/json-ld.tsx) :

1. **`BreadcrumbList`** — Accueil → Démarches catholiques.
2. **`ItemList`** — les 8 démarches, ordonnées.
3. **`FAQPage`** — concaténation `HUB_FAQ` + `demarche.schemaFaq[]`, plafonnée
   à 50 entrées (recommandation Google Rich Results).

Les métadonnées (`generateMetadata`) délèguent à
[`buildPageMetadata`](../../lib/seo/build-page-metadata.ts) (helper story 7.5).

## Pages détail `/demarches/<slug>` (story 7.8)

### Flow utilisateur

```
/demarches ──[clique card]──> /demarches/<slug> ──[CTA]──> mailto: / tel:
                                    │
                                    └── ?paroisse=<slug>  →  contacts adaptés
```

### Structure de page (16 sections ordonnées)

1. **Breadcrumb** visuel (Accueil > Démarches > titre).
2. **Hero** : icône (48 px) + H1 + sousTitre — couleur adaptée à l'icône.
3. **Encart urgence** (obsèques uniquement) : sticky mobile, `role="alert"`, numéro 06 08 93 81 07.
4. **Sélecteur de paroisse mini** : `<select>` qui met à jour `?paroisse=` sans reload.
5. **Résumé** (`demarche.resume`).
6. **Audience** : chips visuels.
7. **Délai typique** + **Coût indicatif** (offrande libre).
8. **Parcours pas-à-pas** : `<ol>` vertical numéroté (`<DemarcheTimeline>`).
9. **Prérequis** : `<ul>` avec check.
10. **Documents à préparer** : `<ul>` avec icône document.
11. **CTA principal** (`<DemarcheCta>`) : 4 variants selon `quiContacter`.
12. **FAQ** : accordion avec `schemaFaq`.
13. **Liens complémentaires**.
14. **Démarches connexes** : 2-3 cards via `getRelatedDemarches()`.
15. **Footer** (`<SiteFooter>`).

### CTA variants

| `quiContacter`     | Paroisse choisie                              | Pas de paroisse             |
| ------------------ | --------------------------------------------- | --------------------------- |
| `pretre`           | Mailto prêtre + Tél paroisse                  | Prompt "choisis d'abord"    |
| `eap`              | Mailto équipe pastorale                       | Prompt "choisis d'abord"    |
| `permanence`       | Tél permanence + Mailto secondaire            | Prompt "choisis d'abord"    |
| `urgence-obseques` | Bouton rouge 06 08 93 81 07 + option paroisse | Bouton rouge 06 08 93 81 07 |

**Règle de privacy** : jamais d'email individuel de prêtre — uniquement l'email
générique de la paroisse.

### SEO détail

- `generateMetadata` : title `<titre> — Démarches catholiques — Nîmes Sud-Ouest`,
  description `sousTitre + résumé`, canonical sans `?paroisse`.
- JSON-LD : `Article` + `FAQPage` + `BreadcrumbList`.
- OG image : branding par défaut.

### Mapping couleur hero

| Icône           | Couleur         |
| --------------- | --------------- |
| `water`, `dove` | bleu-blanc      |
| `bread`         | blanc-doré      |
| `cross`         | violet doux     |
| `rings`         | blanc-rose pâle |
| `candle`        | rouge doux      |
| `door`          | vert doux       |
| `flame`         | orange doux     |

## Pré-filtrage `?paroisse=<slug>`

Si présent et valide (slug parmi les 5 paroisses) :

- bannière en haut « Démarches pour la paroisse <Nom> »,
- chaque lien card propage le query param vers la sous-page (story 7.8),
- le bloc « Tu ne trouves pas ? » utilise les coords de la paroisse.

Si absent ou slug invalide : pas de bannière, contacts fallback urgency.

## Procédure pour ajouter / modifier une démarche

1. Éditer `lib/demarches/catalog.ts`.
2. Si nouvelle démarche : ajouter au tableau et créer une sous-page
   `app/(frontend)/demarches/<slug>/page.tsx` (cf. story 7.8).
3. Si nouveau groupe d'orientation : mettre à jour `DEMARCHE_GROUPS` et
   `GROUP_TITLES` / `GROUP_ORDER` dans `app/(frontend)/demarches/page.tsx`.
4. Incrémenter `DEMARCHES_VERSION`.
5. Vérifier : `pnpm test tests/unit/lib/demarches/` reste vert.
6. Commit + PR + revue.

## Procédure pour modifier une réponse FAQ

1. Identifier la question (FAQ hub dans `HUB_FAQ` ou FAQ par démarche dans
   `schemaFaq`).
2. Éditer la `reponse` (3-5 lignes, langage simple, ton accueillant).
3. Si modification substantielle, incrémenter `DEMARCHES_VERSION` (mineur).
4. Tester rendu local (`pnpm dev`) puis Rich Results Test sur la page
   déployée preview.

## Performance

- Page **SSR statique** (`export const revalidate = 86400`).
- Catalogue tree-shake friendly : `import { DEMARCHES }` ne charge pas Zod
  en runtime (validation seulement en tests).
- SVG inline ≤ 1 kB par icône, total ~6 kB pour 8 icônes.
- Bundle delta cible : ≤ 5 kB gzip (FAQ accordion + DemarcheCard).

## Tests

| Fichier                                                      | Niveau             | Couvre                                                          |
| ------------------------------------------------------------ | ------------------ | --------------------------------------------------------------- |
| `tests/unit/lib/demarches/catalog.test.ts`                   | unit               | Validation Zod, slugs uniques, 8 démarches, pas de prix chiffré |
| `tests/unit/lib/demarches/get-contact-for-paroisse.test.ts`  | unit               | Sanitize + résolution contact                                   |
| `tests/unit/lib/demarches/related-demarches.test.ts`         | unit               | Mapping connexions, boucle interdite, max 3                     |
| `tests/unit/components/demarches/demarche-card.test.tsx`     | component          | Rendu, href, aria, urgent                                       |
| `tests/unit/components/demarches/demarche-cta.test.tsx`      | component          | 4 variants, paroisse/pas paroisse, subject encodé               |
| `tests/unit/components/demarches/demarche-timeline.test.tsx` | component          | Étapes, ol sémantique, numéros                                  |
| `tests/unit/components/ui/faq-accordion.test.tsx`            | component          | Toggle, clavier, aria                                           |
| `tests/integration/demarches-page.test.ts`                   | integration (data) | FAQ JSON-LD < 50 entrées, contact obsèques urgent               |
| `tests/integration/demarches-detail.test.ts`                 | integration (data) | Slugs uniques, parcours présents, mapping related               |
| `tests/e2e/demarches.spec.ts`                                | e2e                | 8 cards, paroisse param, FAQ clavier, picker scroll, axe AAA    |
| `tests/e2e/demarches-detail.spec.ts`                         | e2e                | 8 démarches × 2 viewports, CTA, urgence sticky, axe AAA         |

## Sécurité

- Le catalogue est const TS, pas d'input utilisateur — pas de surface XSS
  côté contenu.
- Les coords paroisse sont sanitizées avant rendu (`sanitizeTel`/`sanitizeEmail`).
- Pas d'e-mail individuel de curé exposé sans consentement (on passe par
  l'e-mail générique paroisse).

## Évolutions futures

- **i18n** : refactor en `{ fr: string; en: string }` (hors scope 1.0).
- **Inscription en ligne** : pour la préparation au mariage / catéchèse —
  pas dans cette story (KISS = mailto + tel).
