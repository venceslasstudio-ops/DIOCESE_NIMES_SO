# Architecture — Page `/dons`

## Vue d'ensemble

La page `/dons` présente les canaux de donation de l'ensemble Nîmes Sud-Ouest sans intégrer de paiement in-app. Tous les dons sont redirigés vers la plateforme officielle du diocèse (`donnons-gard-catholique.fr`).

## Catalogue TypeScript

- **Source** : `lib/dons/catalog.ts` — constante TS figée (6 canaux).
- **Validation** : `lib/dons/schema.ts` — Zod strict + whitelist URL.
- **Versioning** : `CATALOG_VERSION` à incrémenter à chaque modification.

## Canaux

| Slug                  | Titre               | Déductible | URL externe                  |
| --------------------- | ------------------- | ---------- | ---------------------------- |
| `denier`              | Denier de l'Église  | 66 %       | `donnons-gard-catholique.fr` |
| `quete-en-ligne`      | Quête en ligne      | Non        | `donnons-gard-catholique.fr` |
| `mission-paroissiale` | Mission paroissiale | 66 %\*     | `nimes-catholique.fr`        |
| `urgence-caritative`  | Urgence caritative  | 66 %\*     | `nimes-catholique.fr`        |
| `soutien-pretre`      | Soutien aux prêtres | Non        | `eglise.catholique.fr`       |
| `legs-donation`       | Legs et donations   | 66 %       | `nimes-catholique.fr`        |

\*Si reçu fiscal émis.

## Politique éthique

- **Zéro dark pattern** : pas de countdown, pas de popup de sortie, pas de photos exploitatives.
- **Ton sobre** : jamais "Donnez maintenant !", préférer "Faire un don".
- **Transparence** : déductibilité affichée clairement, même quand non éligible.
- **Zéro tracking individuel** : pas de cookies tiers, pas de formulaire, pas de collecte d'email.

## Whitelist URL

Domaines autorisés pour les liens externes :

- `donnons-gard-catholique.fr`
- `nimes-catholique.fr`
- `eglise.catholique.fr`

Pour ajouter un domaine : modifier `URL_WHITELIST` dans `lib/dons/schema.ts` + mettre à jour le test unitaire.

## Procédure pour ajouter un canal

1. Ajouter le slug à `DONATION_SLUGS` dans `lib/dons/schema.ts`.
2. Ajouter l'entrée dans `lib/dons/catalog.ts`.
3. Ajouter l'icône SVG dans `components/dons/donation-icon.tsx`.
4. Incrémenter `CATALOG_VERSION`.
5. Mettre à jour les tests dans `tests/unit/lib/dons/catalog.test.ts`.

## Analytics

Événements Plausible (cookie-less) :

- `Dons Page Viewed`
- `Dons Channel Clicked` `{ channel }`
- `Dons Mission Clicked` `{ missionId }`
- `Dons FAQ Opened` `{ question }`

Pas de redirection intermédiaire interne : le clic externe est tracké directement via Plausible.

## Sécurité

- Tous les liens externes ont `rel="noopener noreferrer"`.
- Validation runtime Zod + test unitaire HTTPS + whitelist.
- Pas d'iframe (`frame-src 'none'` en CSP).
