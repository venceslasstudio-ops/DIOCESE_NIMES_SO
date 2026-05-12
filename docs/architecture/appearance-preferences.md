# Préférences d'apparence — Architecture

## Cycle de vie complet

```
SSR Request
  │
  ├─ Layout lit cookie `aura_theme` (non-HttpOnly, signé HMAC)
  │   └─ Applique data-theme / data-text-size / data-density / data-reduced-motion sur <html>
  │
  ├─ Script inline <head> (< 200 chars) : règle data-theme AVANT hydratation → 0 flash
  │
  ├─ AppearanceProvider (Client) monté dans layout → initialPrefs depuis cookie
  │
  └─ Page /parametres/apparence
       ├─ Server Component : charge prefs fraîches depuis DB (Payload)
       ├─ AppearanceProvider imbriqué avec prefs DB
       └─ Sections Client : useAppearance() → PATCH API on change (debounce 600ms)

PATCH /api/preferences/appearance
  ├─ Auth required (getCurrentUser)
  ├─ Rate-limit 30/60s via Cloudflare KV
  ├─ Zod validation (patchAppearancePrefsSchema)
  ├─ Merge avec prefs existantes + save Payload
  ├─ Si theme modifié → Set-Cookie aura_theme=value.sig
  └─ Retourne AppearancePrefs final
```

## Anti-flash strategy

Le problème : Next.js hydrate le HTML côté client, créant un flash si le thème est appliqué
via `useEffect`.

Solution en 3 couches :

1. **Cookie `aura_theme`** (non-HttpOnly) : persiste le thème entre sessions. Le layout SSR
   lit ce cookie pour pré-rendre les bons data-attributes.

2. **Script inline synchrone** dans `<head>` (avant tout CSS) :

   ```js
   ;(function () {
     var c = document.cookie.match(/aura_theme=([^;.]+)/),
       v = c ? c[1] : 'auto'
     if (v === 'auto') v = matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light'
     var h = document.documentElement
     h.dataset.theme = v
     h.classList.toggle('dark', v === 'dark')
   })()
   ```

   Ce script < 200 chars s'exécute de façon synchrone, avant l'hydratation React.

3. **data-attributes HTML** : le layout applique `data-theme`, `data-text-size`, `data-density`,
   `data-reduced-motion` au SSR. Les CSS tokens réagissent immédiatement.

## Pourquoi le cookie est non-HttpOnly

Le cookie `aura_theme` doit être lisible côté client car :

- Le script inline dans `<head>` doit le lire pour l'anti-flash (avant React).
- Le Provider client doit pouvoir vérifier le thème courant sans requête serveur.

Mesure de sécurité compensatoire : le cookie est **signé HMAC SHA-256** (16 chars tronqués).
Un attaquant ne peut pas injecter une valeur de thème arbitraire sans le `COOKIE_SIGNING_SECRET`.
Le risque XSS est limité : la surface d'attaque est un enum `['light', 'dark', 'auto']`.

## Pourquoi data-text-size et non html { font-size }

Modifier `font-size` sur `<html>` change la base `rem` → casse les espacements, paddings,
tailles de composants sur toute l'app.

`data-text-size` + `--text-base` isole le changement aux éléments texte (p, span, li, etc.)
sans toucher aux unités `rem`.

## Comment ajouter un nouveau toggle

1. Ajouter le champ dans `lib/appearance/schema.ts` (schema + APPEARANCE_DEFAULTS + migrateAppearancePrefs).
2. L'ajouter dans la migration SQL (`migrations/YYYYMMdd_HHmmss_name.ts`).
3. Mettre à jour `payload-types.ts` (champ `appearancePrefs` reste `json`).
4. Créer une section Client dans `app/(frontend)/parametres/apparence/`.
5. Ajouter le CSS token dans `app/globals.css`.
6. Appliquer le dataset dans `lib/appearance/apply.ts`.

## Comment ajouter une palette liturgique

1. Ajouter la saison dans `lib/liturgique/get-current-season.ts` (type `LiturgicalSeason`).
2. Ajouter les tokens CSS dans `app/globals.css` ([data-liturgical-season='...'] { --color-primary: ... }).
3. Connecter `getCurrentSeason()` à la vraie logique calendrier (story 3.3).
4. Le layout applique déjà `data-liturgical-season` depuis `getCurrentSeason()`.

## Comportement multi-device (AC-8)

- User connecté : prefs stockées en DB (`utilisateurs.appearancePrefs`).
- Visiteur : thème stocké en cookie `aura_theme` uniquement.
- À la connexion : les prefs DB **gagnent** sur le cookie (aucun écrasement).
- Le cookie `aura_theme` est rafraîchi à chaque PATCH qui modifie le thème.
