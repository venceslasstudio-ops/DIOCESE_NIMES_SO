# Politique robots.txt

## Position éditoriale anti-IA générative

Le diocèse de Nîmes refuse explicitement que son contenu liturgique et communautaire alimente des entraînements d'IA générative tiers sans cadre défini. Cette politique est matérialisée dans `app/robots.txt/route.ts` par le blocage des user-agents connus de scrapers IA.

## User-agents bloqués

- `GPTBot` (OpenAI)
- `ClaudeBot` (Anthropic)
- `anthropic-ai` (Anthropic)
- `Google-Extended` (Google / Gemini)
- `CCBot` (Common Crawl)
- `PerplexityBot` (Perplexity)

## Procédure d'évolution

Pour ajouter ou retirer un user-agent : modifier directement `app/robots.txt/route.ts` dans le tableau `BLOCKED_USER_AGENTS`.

## Environnement preview

Sur `NEXT_PUBLIC_ENVIRONMENT !== 'production'`, le `robots.txt` retourne `Disallow: /` pour tout interdire.
