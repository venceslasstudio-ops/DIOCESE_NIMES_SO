# ADR-052 : Plausible cookieless = pas de bandeau cookies CNIL

## Contexte

Story 9.4 AC-7 impose d'évaluer la nécessité d'un bandeau de consentement cookies.

## Décision

**Pas de bandeau cookies obligatoire** car :

- Plausible est configuré en mode cookie-less.
- Aucune donnée personnelle n'est stockée (pas d'IP, pas de cookie, pas de fingerprinting).
- Conforme à la **recommandation CNIL 2022** sur les outils de mesure d'audience exemptés.

## Mesures de transparence

- Mention dans `/legal/confidentialite` : "Plausible est utilisé sans cookie ni tracking individuel".
- Opt-out global disponible dans `/parametres/confidentialite` (`localStorage.plausible_ignore=true`).

## Préparation future

- Code bandeau prêt mais désactivé via `NEXT_PUBLIC_CONSENT_BANNER_ENABLED=false`.
- Si ajout d'un outil non-exempté (Google Analytics, Meta Pixel, etc.) → activer le bandeau.

## Conséquences

- Positif : UX dégradée, pas de friction inutile pour les paroissiens.
- Négatif : si audit CNIL conteste l'exemption, bandeau à activer sous 30 j.
