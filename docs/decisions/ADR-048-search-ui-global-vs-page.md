# ADR-048 — SearchBar dans le layout global ET page /recherche dédiée

**Statut** : Accepté  
**Date** : 2026-05-13

## Contexte

La story 8.9 demande une expérience de recherche complète. Deux surfaces sont envisageables : une barre persistante dans le layout (accès immédiat depuis n'importe quelle page) et une page dédiée `/recherche` pour les résultats paginés avec filtres.

## Décision

Les deux surfaces coexistent avec des rôles distincts :

- **SearchBar (layout)** : accès rapide, 5 suggestions inline, navigation clavier, raccourcis `/` et `Cmd+K`. Redirige vers `/recherche` pour afficher tous les résultats.
- **Page /recherche** : résultats paginés (cursor-based), filtres URL-synced (paroisse, type, période, tri), état vide, état erreur, badge dégradé, NoScript form.

## Alternatives écartées

- **Barre seule sans page dédiée** : pas de filtres, pas de pagination, pas de partage d'URL de résultats, pas de SEO SearchAction.
- **Page seule sans barre persistante** : friction trop élevée (l'utilisateur doit naviguer vers /recherche avant de taper).
- **Modal overlay plein-écran desktop** : casse le contexte de navigation ; les résultats ne sont pas bookmarkables.

## Conséquences

- La SearchBar est un Client Component léger ; elle ne bloque pas le rendu du layout.
- La NavbarShell (WebGL) n'est pas re-rendue car SearchBar est posée en dehors de NavbarShell dans l'arbre React.
- Les URLs `/recherche?q=...&paroisse=...` sont partageables et indexables pour le JSON-LD SearchAction.
- Le hook `useSearchFilters` centralise la lecture/écriture des params URL pour éviter la duplication.
