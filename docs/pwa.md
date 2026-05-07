# PWA — Paroisse Nîmes Sud-Ouest

## Installation sur l'écran d'accueil

### Android (Chrome)

1. Ouvrir l'app dans Chrome
2. Menu ⋮ → **"Ajouter à l'écran d'accueil"**
3. Confirmer le nom → l'icône apparaît sur l'écran d'accueil
4. L'app démarre en mode standalone (sans barre de navigation Chrome)

### iOS (Safari)

1. Ouvrir l'app dans Safari (pas Chrome ni Firefox — iOS exige Safari pour l'installation)
2. Bouton partage ↑ → **"Sur l'écran d'accueil"**
3. Confirmer → l'app démarre en mode standalone
4. **Prérequis push (iOS 16.4+) :** l'app doit être installée à l'écran d'accueil pour recevoir des notifications push

---

## Stratégies de cache (Service Worker)

| Ressource                                      | Stratégie                 | TTL      | Max entries |
| ---------------------------------------------- | ------------------------- | -------- | ----------- |
| App shell (précaché)                           | Précache Serwist          | ∞        | n/a         |
| CSS / JS (`/_next/static/`)                    | StaleWhileRevalidate      | 7 jours  | n/a         |
| Polices                                        | CacheFirst                | 30 jours | 30          |
| Lectures AELF (`/api/aelf/lectures`)           | StaleWhileRevalidate      | 24h      | 30          |
| Horaires paroisses (`/api/paroisses/horaires`) | StaleWhileRevalidate      | 24h      | 5           |
| Annonces récentes (`/api/annonces/recent`)     | StaleWhileRevalidate      | 1h       | 20          |
| Images                                         | CacheFirst                | 30 jours | 100         |
| API dynamique (fallback)                       | NetworkFirst (timeout 3s) | 1h       | 50          |

Le SW ne s'enregistre **jamais en développement** (`NODE_ENV === 'development'`) pour préserver le HMR Next.js.

---

## Régénérer les icônes

```bash
pnpm icons:generate
```

Le script utilise `pwa-asset-generator` à partir de `public/icons/source/icon.svg` (placeholder logo diocèse). Lorsque le logo diocèse final sera disponible, remplacer ce fichier SVG et relancer la commande.

Fichiers générés dans `public/icons/` :

- `manifest-icon-192.png` / `manifest-icon-192.maskable.png`
- `manifest-icon-512.png` / `manifest-icon-512.maskable.png`
- `apple-icon-180.png`
- `favicon-196.png`
- `apple-splash-*.png` (35+ splash screens iOS)

Les icônes supplémentaires (48, 72, 96, 144, 168, 1024 px) sont générées via sharp depuis le SVG source.

---

## Offline

La page `/offline` est précachée par Serwist et servie à la place de toute page non disponible hors connexion. Elle propose les liens vers Accueil et Prier (habituellement mis en cache par le SW).

Le hook `useOnlineStatus` (lib/pwa/useOnlineStatus.ts) surveille les événements `online`/`offline` et expose `{ online: boolean, effectiveType: '4g'|'3g'|... }`. Il alimente le `<OfflineBanner />` affiché en haut de l'app quand la connexion est perdue.

---

## Notifications push (iOS 16.4+ / Android)

Le `'push'` event listener dans `app/sw.ts` est un stub prêt pour l'implémentation complète en **Story 5.x**. Prérequis :

- HTTPS en prod (obligatoire)
- App installée à l'écran d'accueil sur iOS
- Clés VAPID générées (story 1.14)

---

## Troubleshooting

**Le SW ne s'installe pas en dev**
→ Normal. Lancer `pnpm build && pnpm start` pour tester en mode production.

**L'icône iOS est vide / mauvaise taille**
→ Vérifier que `/icons/apple-icon-180.png` existe. Vider le cache Safari ou réinstaller l'app.

**Le prompt "Ajouter à l'écran d'accueil" n'apparaît pas sur Android**
→ Chrome attend que l'utilisateur interagisse avec le site. Vérifier que le manifest est valide (DevTools → Application → Manifest).

**Mise à jour SW non détectée**
→ L'`<UpdateBanner />` s'affiche quand un nouveau SW est installé en arrière-plan. Un rechargement de page l'active.
