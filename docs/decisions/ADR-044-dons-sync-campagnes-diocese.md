# ADR-044 — Synchronisation dynamique des campagnes de donations diocésaines

## Contexte

La page `/dons` affiche actuellement un catalogue statique de 6 canaux de donation. Le diocèse souhaite que les campagnes ponctuelles (collectes, urgences, projets) apparaissent dynamiquement sur cette page sans intervention manuelle.

## Décision

Mise en place d'un **système de synchronisation périodique** avec cache local :

1. **Collection `CampagnesDonationsCache`** dans Payload CMS pour stocker les campagnes récupérées.
2. **Provider abstrait** (`lib/dons/providers/`) supportant deux modes : API JSON et scraping HTML.
3. **Sync service** (`lib/dons/sync-campagnes.ts`) avec logique de diff (create/update/deactivate).
4. **Cron Cloudflare** (`crons[tasks]` à HH:13) + trigger manuel admin.
5. **Grille React** (`CampagnesDioceseGrid`) affichée sur `/dons` avec badge de fraîcheur.

## Justification

- **Dégradation contrôlée** : si la source est indisponible, le cache reste affiché (pas de page blanche).
- **Sécurité** : whitelist d'URL, sanitisation HTML, User-Agent identifié, audit log.
- **Flexibilité** : le provider est interchangeable (API ↔ scraping ↔ noop) via une variable d'environnement.
- **Pas de dépendance externe en temps réel** : la page `/dons` lit le cache, pas la source distante.

## Conséquences

### Positives

- Campagnes toujours à jour sans PR ni déploiement.
- Historique des campagnes conservé (statut `terminee`).
- Admin peut forcer une sync ou désactiver une campagne.

### Négatives

- Latence de synchronisation : les nouvelles campagnes apparaissent dans un délai de 1h (cron) ou après action admin.
- Complexité opérationnelle supplémentaire (cron, provider, env vars).

## Alternatives rejetées

- **Iframe plateforme externe** : risque CSP, UX dégradée, pas de contrôle sur l'affichage.
- **Page /dons qui fetch directement la source à chaque requête** : latence, SPOF, pas de dégradation possible.
- **Webhook push depuis la plateforme diocésaine** : impossible, la plateforme n'expose pas de webhook.
