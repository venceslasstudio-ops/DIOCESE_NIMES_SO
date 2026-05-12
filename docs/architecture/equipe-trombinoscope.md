# Architecture — Page « Notre équipe » (trombinoscope)

## Vue d'ensemble

La page `/equipe` présente un trombinoscope de l'ensemble pastoral du pôle Nîmes Sud-Ouest. Elle regroupe les profils publics des prêtres, diacres, religieux, responsables EAP et laïcs engagés, avec des filtres par paroisse et catégorie pastorale.

## Structure de la page

```
app/(frontend)/equipe/page.tsx
├── Hero compact (H1 + sous-titre)
├── EquipeFilterBar (sticky, client)
│   ├── Filtre paroisse (chips)
│   └── Filtre catégorie pastorale (chips)
├── Contenu (SSR)
│   ├── Vue groupée par paroisse (défaut)
│   │   └── EquipeGroupSection × N
│   │       └── EquipeCard
│   └── Vue flat (filtre actif)
│       └── EquipeGrid
│           └── EquipeCard
└── Schema.org ItemList + Breadcrumb
```

## Logique de groupage

### Vue par défaut (`paroisse=toutes` + `categorie=tous`)

Les membres sont groupés par paroisse d'affichage public (`paroissesAffichagePublic` ou fallback `paroisse`).

- Une personne liée à plusieurs paroisses apparaît dans **chaque** section correspondante.
- Aucun doublon dans une même section.
- Personnes sans paroisse → section "Au service de l'ensemble pastoral".

### Vue filtrée

Dès qu'un filtre paroisse OU catégorie est actif, l'affichage passe en **flat** (grille simple sans groupes), trié par `ordreAffichage` ASC puis `nom` ASC.

## Helpers

| Fichier                              | Rôle                                                                                             |
| ------------------------------------ | ------------------------------------------------------------------------------------------------ |
| `lib/equipe/get-all-team-members.ts` | Récupère tous les profils publics actifs, avec cache `unstable_cache` (tag `equipe:all`, 30 min) |
| `lib/equipe/group-by-paroisse.ts`    | Pure function : liste → `Record<paroisseSlug, TeamMember[]>` + bucket `__transverse`             |

## Politique filtres URL

- `?paroisse=<slug>|toutes` (défaut : `toutes`)
- `?categorie=pretre|diacre|religieux|eap|laic|tous` (défaut : `tous`)
- Bookmarkable. Changement via `router.replace` sans reload.
- Query params validés par liste blanche côté serveur.

## Procédure pour ajouter un membre

1. Admin Payload → collection `Utilisateurs`.
2. Remplir `nom`, `jobTitle`, `categoriePastorale`, `paroisse` (ou `paroissesAffichagePublic`).
3. Activer `publicProfile = true`.
4. Le slug est généré automatiquement (hook `beforeChange`).
5. L'ordre d'affichage est contrôlé par `ordreAffichage`.
6. Le cache `equipe:all` est invalidé automatiquement (hook `afterChange` sur champs pertinents).

## Composants

| Composant            | Type   | Description                                                                                                                      |
| -------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------- |
| `EquipeCard`         | Client | Carte personne avec avatar, nom, fonction, chip paroisse. Pattern sans `<a>` imbriqué (chip positionnée en absolu hors du Link). |
| `EquipeFilterBar`    | Client | Barre sticky de filtres. Utilise `useParish` pour la liste des paroisses. Respecte `safe-area-inset-top`.                        |
| `EquipeGrid`         | Client | Grille responsive (2/3/4-5 cols). Affiche `EquipeEmptyState` si 0 résultats.                                                     |
| `EquipeGroupSection` | Client | Section `<section>` avec titre H2 + grille de cards.                                                                             |
| `EquipeEmptyState`   | Client | Message empathique + bouton réinitialiser filtres.                                                                               |

## Performance

- SSR avec `revalidate: 1800` (30 min).
- Filtrage côté client (10–30 personnes max).
- Images avatar lazy-loaded sauf les 6 premières.
- Bundle delta estimé < 5 kB gzip pour les composants d'équipe.

## Sécurité

- Seuls les profils `publicProfile=true` sont exposés.
- Les utilisateurs archivés ou suspendus sont exclus.
- Pas d'email/téléphone personnel exposé.

## Liens

- Story 7.9 — Profils publics détaillés (`/equipe/[slug]`)
- Story 9.8 — Seed data NDE complète (fournit les données réelles)
