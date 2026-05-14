# ADR-056 — Choix du sous-domaine `nimes-sud.catholique.fr` plutôt qu'un TLD dédié

## Statut

Accepté (story 9.6)

## Contexte

La plateforme paroissiale Nîmes Sud-Ouest a besoin d'un domaine public stable pour la production. Deux options étaient envisageables :

1. **TLD dédié** : `paroissenimessud.fr` (ou équivalent).
2. **Sous-domaine du diocèse** : `nimes-sud.catholique.fr`.

## Décision

Nous retenons le **sous-domaine `nimes-sud.catholique.fr`**.

## Justification

- **Coût zéro** : le diocèse de Nîmes possède déjà la zone `catholique.fr`. Aucun achat de nom de domaine ni renouvellement annuel.
- **Autorité institutionnelle** : un sous-domaine du diocèse renforce la crédibilité et la reconnaissance pastorale. Un TLD indépendant pourrait être perçu comme un site communautaire sans lien officiel.
- **Cohérence de marque** : la maison diocésaine `nimes-catholique.fr` et ses paroisses partagent la même racine. Les futurs sous-domaines paroissiaux pourront suivre le même schéma (`nom-paroisse.catholique.fr`).
- **Gestion DNS centralisée** : Hybride Conseil gère la zone `catholique.fr` — la sécurité, la surveillance et les mises à jour DNS sont externalisées auprès d'un prestataire diocésain.

## Inconvénients acceptés

- **Dépendance au diocèse** : toute modification DNS nécessite un ticket auprès d'Hybride Conseil (délai de quelques heures à quelques jours).
- **Partage de zone** : les records SPF/DKIM du sous-domaine doivent être soigneusement isolés pour ne pas affecter `nimes-catholique.fr`.
- **Cookie scope** : `Domain` attribute interdit sur les cookies pour éviter toute fuite vers les autres sous-domaines de `catholique.fr`.

## Conséquences

- Les emails transactionnels utilisent `mail.nimes-sud.catholique.fr` (sender domain Resend).
- Les CORS, CSP et canonical tags pointent tous vers `nimes-sud.catholique.fr`.
- Le runbook `domain-rollback.md` prévoit un retour vers `*.pages.dev` en cas d'incident.

## Références

- Story 9.6 — Configuration du domaine.
- `docs/runbooks/dns-records.md`
