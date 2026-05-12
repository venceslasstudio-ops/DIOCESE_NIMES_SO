# Sitemap XML dynamique

## Structure

- **Index** : `/sitemap.xml` — `sitemapindex` pointant vers les sous-sitemaps.
- **Sous-sitemaps** :
  - `/sitemap-static.xml` — pages statiques publiques
  - `/sitemap-paroisses.xml` — 5 pages `/paroisses/[slug]`
  - `/sitemap-annonces.xml` — annonces publiées
  - `/sitemap-homelies.xml` — homélies
  - `/sitemap-evenements.xml` — événements futurs + passés < 12 mois
  - `/sitemap-groupes.xml` — groupes publics actifs
  - `/sitemap-equipe.xml` — profils prêtres publics

## Logique d'inclusion/exclusion

**Inclus** : statut `published`, `_status` `published` (Payload drafts), actif si applicable.

**Exclus** :

- `/admin/*`, `/parametres/*`, `/notifications`, `/messagerie/*`
- `/connexion`, `/onboarding`, `/auth/*`, `/admin-login`, `/api/*`
- `/dev/*`, `/i/*`, `/_next/*`, `/offline`
- `/newsletter/desabonne`, `/newsletter/confirmation-reussie`, `/newsletter/deja-inscrit`
- Événements catégorie `privee` et > 12 mois

## Priorité / Changefreq

| Type              | Changefreq | Priority |
| ----------------- | ---------- | -------- |
| Home              | daily      | 1.0      |
| Paroisses         | weekly     | 0.9      |
| Démarches hub     | monthly    | 0.9      |
| Annonces < 30j    | daily      | 0.8      |
| Annonces > 30j    | daily      | 0.5      |
| Homélies < 30j    | monthly    | 0.7      |
| Homélies > 30j    | monthly    | 0.4      |
| Événements futurs | monthly    | 0.7      |
| Événements passés | monthly    | 0.3      |
| Équipe            | monthly    | 0.6      |
| Groupes           | monthly    | 0.6      |
| Légal             | yearly     | 0.3      |

## Cache

- CDN : `Cache-Control: public, s-maxage=3600, stale-while-revalidate=86400`
- Helpers Payload : `unstable_cache` 30 min avec tags `sitemap:*`

## Invalidation

À câbler via hooks Payload `afterChange/afterDelete` sur chaque collection avec `revalidateTag('sitemap:annonces')`, etc. (TODO story 7.4 Task 5).

## Chunking

Lazy — si une collection dépasse 40 000 entrées, implémenter la pagination `?page=N` sur le sub-sitemap.
