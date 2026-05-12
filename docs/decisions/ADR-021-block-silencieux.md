# ADR-021 — Blocage silencieux (pas de notification au bloqué)

## Statut

Accepté — story 6.6

## Contexte

Lorsqu'un utilisateur A bloque un utilisateur B, il y a deux approches UX possibles :

1. **Notifier B** qu'il a été bloqué par A.
2. **Ne rien dire** à B — le blocage est silencieux.

## Décision

Le blocage est **silencieux** : B n'est pas notifié.

## Rationale

### Anti-escalade

Notifier une personne qu'elle est bloquée peut provoquer des réactions agressives (comptes multiples, harcèlement déplacé, contact via d'autres canaux). Le silence réduit la surface d'attaque.

### UX standard

Twitter, Instagram, LinkedIn, Discord — tous utilisent le blocage silencieux. C'est le pattern attendu par les utilisateurs.

### Modération efficace

Un modérateur qui bloque un utilisateur pour harcèlement ne veut pas que cet utilisateur sache immédiatement qu'il a été repéré. Le silence laisse le temps à l'équipe de modération d'agir.

### Implémentation simple

Pas besoin de queue de notifications, pas de template email, pas de logique conditionnelle "si bloqué, ne pas notifier sur le blocage mais notifier sur le reste". Le blocage silencieux est un simple non-événement.

## Conséquences

- B peut continuer à interagir avec A **sans savoir** que ses messages/comments ne sont pas visibles. C'est acceptable : le but est de protéger A, pas d'édiqueter B.
- B peut créer un second compte pour contourner le blocage. C'est un problème plus large (détection de comptes multiples) qui sort du scope de cette story.
- Les modérateurs/super-admins peuvent voir les relations de blocage dans l'admin Payload.
