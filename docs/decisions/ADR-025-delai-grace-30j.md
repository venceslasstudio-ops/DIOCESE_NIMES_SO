# ADR-025 — Délai de grâce 30 jours pour la suppression de compte

## Contexte

RGPD art. 17 n'impose pas de délai de grâce, mais la pratique industrielle (Google, Facebook) utilise 30 jours.

## Décision

**30 jours** entre confirmation et exécution effective.

## Pourquoi

- Standard industrie.
- Mitigation du risque d'attaque compte (attaquant qui accède 5 min peut déclencher suppression).
- Fenêtre de récupération en cas d'erreur humaine.

## Sécurité

- Lien magique de confirmation (JWT 24h) obligatoire.
- Email d'annulation à chaque transition.
- Pas d'auto-annulation si reconnexion pendant la fenêtre (intention explicite obligatoire).
