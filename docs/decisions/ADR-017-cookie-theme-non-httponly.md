# ADR-017 — Cookie `aura_theme` non-HttpOnly avec signature HMAC

**Date :** 2026-05-11
**Statut :** Accepté

## Contexte

Pour éviter le flash de thème au chargement (FOUC), le thème doit être appliqué avant
l'hydratation React. La seule façon d'y parvenir est un script inline synchrone dans `<head>`
qui lit le thème depuis une source disponible immédiatement.

Options envisagées :

1. `localStorage` → inaccessible côté serveur (SSR aveugle), flash inévitable.
2. Cookie **HttpOnly** → inaccessible côté client, le script inline ne peut pas le lire.
3. Cookie **non-HttpOnly, non-signé** → lisible partout mais injectable par XSS ou manipulation.
4. Cookie **non-HttpOnly, signé HMAC** → lisible partout, résistant à la manipulation.

## Décision

Utiliser l'option 4 : cookie `aura_theme`, non-HttpOnly, signé avec un HMAC SHA-256 tronqué
à 16 caractères via `COOKIE_SIGNING_SECRET` (≥ 32 bytes aléatoires, rotaté annuellement).

Format : `aura_theme=light.HMAC16chars; SameSite=Lax; Secure; Max-Age=2592000`

## Conséquences

**Positif :**

- Le script anti-flash peut lire et appliquer le thème en < 5ms, avant React.
- Le layout SSR peut lire le cookie pour pré-rendre les data-attributes corrects.
- Un attaquant ne peut pas forger une valeur de thème sans le secret.

**Négatif / Risques :**

- Le cookie est lisible par JavaScript → surface XSS. Mitigé par CSP stricte + valeurs
  limitées à l'enum `['light', 'dark', 'auto']`.
- `COOKIE_SIGNING_SECRET` doit être stocké comme secret dans Cloudflare Pages.
- Rotation annuelle nécessaire (invalide les cookies existants → fall back sur 'auto').

## Sécurité complémentaire

- La valeur est validée par `verifyCookieValue()` avant utilisation dans l'API.
- Dans le layout SSR, la valeur est extraite du cookie **sans vérification HMAC** (lecture
  de base pour le rendu initial) — le Provider client vérifie la cohérence.
- `timingSafeEqual` utilisé pour la comparaison HMAC (résistance timing attacks).
