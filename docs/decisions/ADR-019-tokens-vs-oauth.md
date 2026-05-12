# ADR-019 — Tokens aléatoires vs OAuth 2.0 pour les calendriers externes

## Contexte

La story 6.5 demande de permettre aux utilisateurs d'ajouter des événements paroissiaux dans leur agenda externe. Deux approches étaient possibles :

1. **OAuth 2.0** : l'app demande l'accès au calendrier Google/Outlook de l'utilisateur et pousse les événements.
2. **Tokens aléatoires** : l'app génère une URL `.ics` privée que l'utilisateur copie dans son agenda.

## Décision

Adopter les **tokens aléatoires révocables** (URL `.ics` publique mais non découvrable).

## Rationale

### Pourquoi pas OAuth ?

- **Complexité** : Google Calendar, Apple iCloud et Outlook ont chacun des APIs différentes (REST, CalDAV, Graph API).
- **Scope UX** : demander « accès à ton calendrier » fait peur aux utilisateurs non-tech.
- **Synchronisation** : avec OAuth, l'app doit gérer la synchro bidirectionnelle (création, modification, suppression) — complexité majeure.
- **Interopérabilité** : un flux `.ics` standard fonctionne partout sans code spécifique par fournisseur.

### Pourquoi tokens aléatoires ?

- **Simplicité** : générer un token = 1 ligne de code.
- **Interopérabilité** : iCal est un standard RFC 5545 supporté par tous les agendas.
- **Contrôle utilisateur** : l'utilisateur choisit exactement quoi synchroniser (paroisses, types, inscriptions).
- **Révocation simple** : un clic sur « Révoquer » et le flux devient 404 instantanément.
- **Pas de credentials tiers** : on ne stocke jamais de token Google/Apple/Microsoft.

## Inconvénients acceptés

- **Latence de synchro** : les agendas externes polluent typiquement toutes les 5-15 min. Pas de temps réel.
- **Leak possible** : si l'utilisateur partage son URL par erreur. Mitigé par entropie 192 bits + rotation facile.
- **Pas de push** : les mises à jour ne sont pas poussées activement. L'agenda doit poller.

## Conséquences

- Architecture orientée « pull » (l'agenda externe fetch le `.ics`).
- Pas de dépendance aux APIs tierces.
- Sécurité basée sur l'entropie et la révocation, pas sur l'authentification OAuth.
