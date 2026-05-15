# ADR-006 : Auto-save avec debounce (pas de bouton « Enregistrer »)

## Contexte

La page `/parametres/notifications` contient ~30 switches + time pickers. Un bouton « Enregistrer » classique créerait de la friction.

## Option A : bouton « Enregistrer »

- **Pro** : explicite, pas de surprise, moins de requêtes réseau
- **Con** : friction UX, oubli fréquent, pattern daté

## Option B : auto-save debounce 600 ms

- **Pro** : UX moderne (Linear, Notion, Apple Settings), récompense immédiate, pas d'oubli
- **Con** : risque de perte si fermeture brutale avant debounce, plus de requêtes réseau

## Décision

Option B avec :

- Debounce 600 ms (assez rapide pour sentir la réactivité, assez lent pour éviter le spam)
- Optimistic update local immédiat
- Indicateur discret « Modifications enregistrées » (aria-live)
- Revert automatique en cas d'erreur 422/500
- Rate-limit API 30 req / 60 s pour protéger le backend

## Conséquences

- Bundle client plus complexe (gestion d'état + annulation requête)
- Nécessite AbortController pour éviter les courses
- Accessible : le statut est lu par les lecteurs d'écran via `aria-live="polite"`
