# Stratégie de cache — projet Paroisse Nîmes Sud-Ouest

## Couches

1. **CDN Cloudflare** : pages publiques SSR (`Cache-Control: public, max-age=…, s-maxage=…, stale-while-revalidate=…`).
2. **`unstable_cache` Next.js** : queries Payload tagguées, revalidées par tag.
3. **`force-cache` fetch** : appels AELF, branding, paroisses statiques.
4. **`Cache-Control: private, no-store`** : tous les endpoints retournant des
   données utilisateur identifiables.

## Tags de revalidation

| Tag                           | Émis par                                 | Invalidé par                                                                                |
| ----------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------- |
| `parametres-summary:<userId>` | `lib/parametres/summaries.ts` (TTL 30 s) | tout PATCH sur profil, prefs apparence, calendriers, confidentialité, suppression de compte |
| `paroisses`                   | `lib/payload/getParoisses` (TTL 1 h)     | hook `afterChange` Paroisses                                                                |
| `branding`                    | `lib/payload/getBranding` (TTL 10 min)   | hook `afterChange` Settings                                                                 |
| `homelies:<paroisseSlug>`     | listing homélies                         | hook `afterChange` Homelies                                                                 |
| `feed:<paroisseSlug>`         | feed accueil                             | hook `afterChange` Annonces / Evenements                                                    |

## Règles d'or

1. **Tout endpoint privé répond `Cache-Control: private, no-store`** — pas
   d'exception. Les fuites de cache CDN sont catastrophiques (réponse d'un user
   servie à un autre).
2. **Toute écriture qui modifie un summary doit appeler `revalidateTag`**
   immédiatement après le save Payload. Le hub `/parametres` lit ces summaries
   en SSR, on ne peut pas tolérer un délai.
3. **Caches DOM (`force-cache`) uniquement pour l'immutable** (catalogues
   saints, lectures AELF d'une date donnée, fichiers liturgiques).
4. **Cron jobs qui mutent des données utilisateur** doivent appeler
   `revalidateTag` pour purger les summaries — ex : `account-deletion-execute`,
   `account-deletion-expire-pending`.

## Pièges identifiés Epic 6

- **Cookie `aura_theme` SSR** : signé HMAC mais lecture SSR doit appeler
  `verifyCookieValue()` — sinon un utilisateur peut forger son rendu côté
  serveur. Fixé dans `app/(frontend)/layout.tsx`.
- **Audit log `photoUrl`** : redacté en `{ changed: true }` — éviter de
  remettre la URL en clair dans l'audit.
- **Anti-flash inline script** : limité < 200 chars + commentaire explicite,
  CSP `script-src` strict prévu pour Epic 9 (hash SHA-256 ou nonce).

## À traiter en Epic 9

- Audit complet `Cache-Control` sur tous les endpoints (story 9.4).
- CSP `script-src` strict avec hash du script anti-flash.
- HSTS, COEP/COOP/CORP selon résultats audit.
