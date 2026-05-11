# ADR-008 — Snapshot digest global + personnalisation au rendu

## Statut

Accepté — 2026-05-11

## Contexte

Le digest hebdomadaire doit envoyer un contenu personnalisé par paroisses suivies à un volume pouvant atteindre 2000 destinataires. Deux options étaient possibles : composer un snapshot par utilisateur ou composer un snapshot global puis filtrer au rendu.

## Décision

Composer un `DigestSnapshot` global par `weekISO`, le stocker dans `DigestRuns.previewSnapshot`, puis appliquer la personnalisation dans `renderDigest()` selon les paroisses suivies du destinataire.

## Justification

- **Performance** : une seule passe de composition Payload/PostgreSQL par semaine au lieu d'une requête complète par destinataire.
- **Rejouabilité** : le snapshot global permet de reproduire un aperçu ou un envoi sans reconsulter toutes les collections métier.
- **Simplicité opérationnelle** : les runs restent lisibles et auditables via `DigestRuns`.
- **Coût mémoire maîtrisé** : les limites par section bornent le snapshot et le HTML final reste sous le seuil Gmail de 102 kB.

## Conséquences

- `renderDigest()` doit toujours filtrer les sections selon `followedParoisseSlugs`.
- Un destinataire dont le snapshot filtré est vide doit être ignoré par la future boucle d'envoi.
- Le HTML rendu n'est pas stocké en base, car il est régénérable depuis le snapshot et le destinataire.
