# ADR-033 : Politique éditoriale anti-IA générative

## Contexte

Les modèles d'IA générative (LLM, image) s'entraînent massivement sur du contenu web public sans consentement explicite. Le diocèse de Nîmes dispose d'un corpus liturgique et communautaire dont il souhaite contrôler l'usage.

## Décision

Bloquer explicitement dans `robots.txt` les user-agents identifiés de scrapers d'IA générative : `GPTBot`, `ClaudeBot`, `anthropic-ai`, `Google-Extended`, `CCBot`, `PerplexityBot`.

## Rationale

- **Respect du contenu éditorial** : homélies, pensées, textes liturgiques — le diocèse en est l'auteur et souhaite un cadre d'utilisation.
- **Légal / RGPD** : position préventive en attendant un cadre réglementaire clair sur le scraping pour entraînement.
- **Réversibilité** : `robots.txt` est modifiable en 1 commit ; aucun verrou technique.

## Alternatives rejetées

- Laisser libre accès : incompatible avec la position du diocèse.
- Bloquer _ tous _ les crawlers : pénaliserait le référencement Google/Bing légitime.
- Header `X-Robots-Tag: noai` : hors périmètre code (à configurer côté Cloudflare, story 9.4).

## Conséquences

- Les contenus ne seront pas (via ces crawlers) dans les datasets publics des IA génératives.
- Cette liste est évolutive : les nouveaux crawlers devront être ajoutés manuellement.
- N'empêche pas un scraping déguisé (user-agent générique) ; complémentaire avec rate limiting.
