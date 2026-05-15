# Stratégie PWA iOS — Prompt d'installation & Digest email

## Contexte

Apple n'expose aucune API permettant à une page web de déclencher un prompt natif d'installation.  
Contrairement à Android (qui dispose de l'événement `beforeinstallprompt` dans Chrome), iOS requiert une installation **manuelle** via Safari → Partager → Sur l'écran d'accueil.

De plus, Web Push sur iOS n'est disponible que depuis **iOS 16.4**, et uniquement dans la PWA installée (mode standalone). En dehors du mode standalone, `PushManager` est absent du contexte Safari iOS.

## Pourquoi pas de prompt Android ?

Android Chrome déclenche automatiquement un mini-banner natif ("Add to Home Screen") après quelques visites qualifiantes. Doublonner ce mécanisme avec notre propre UI serait redondant et confus.

Si un prompt Android custom est souhaitable à l'avenir, écouter `beforeinstallprompt` et afficher notre UI custom (story 7.x ou 9.x) — sans jamais bloquer le prompt natif.

## Détection iOS robuste

```typescript
// UA classique
const isIos =
  /iPad|iPhone|iPod/.test(ua) ||
  // iPadOS 13+ masquerade macOS
  (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)

// Mode standalone (PWA installée)
const isStandalone =
  window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true
```

`navigator.standalone` est une propriété non-standard d'Apple, dépréciée mais encore fiable jusqu'à iOS 18+. `matchMedia` est la source de vérité CSS.

## In-App Browser (IAB)

Facebook, Instagram, et TikTok injectent leur propre WebView. L'installation est impossible depuis ce contexte — le bouton « Sur l'écran d'accueil » n'est pas disponible. On affiche à la place un bandeau qui guide vers l'ouverture dans Safari.

Détection : `/(FBAN|FBAV|Instagram|TikTok|Line)/i.test(userAgent)`

## UX du bandeau

```
┌─────────────────────────────────────────────────┐
│ [Icon] Installe l'app sur ton écran d'accueil   │
│        Pour recevoir les notifications push iOS  │
│                   [Voir comment] [Digest] [✕]    │
└─────────────────────────────────────────────────┘
        ↑ fixed bottom, au-dessus de la navbar
```

### Règles d'affichage

| Condition                                   | Comportement                    |
| ------------------------------------------- | ------------------------------- |
| `isIos && !isStandalone && !isInAppBrowser` | Afficher le prompt              |
| Dismiss → cookie 14 j                       | Masquer pendant 14 j            |
| ≥ 5 visites en 14 j malgré cookie           | Ré-afficher (rappel doux)       |
| Mode standalone détecté                     | Jamais afficher                 |
| IAB détecté                                 | Afficher bandeau IAB alternatif |

### Positionnement

Le bandeau est `position: fixed`, isolé dans son propre stacking context (`z-index: 40`). Il **n'est pas** dans le tree de la navbar Liquid Glass, évitant tout impact sur les animations WebGL.

Le `padding-bottom` du `<main>` inclut déjà la hauteur de la navbar + `safe-area-inset-bottom` — si le bandeau est visible, les 80 px supplémentaires n'écrasent pas le contenu car il est positionné au-dessus de la navbar, pas entre la navbar et le contenu.

## Persistance du dismiss

1. **Cookie JS** `iosInstallPromptDismissedAt` (14 j, `httpOnly: false`, `sameSite=Lax`)  
   → lu immédiatement côté client pour décider d'afficher ou non.

2. **Champ Payload** `utilisateurs.iosInstallDismissedAt` (date, users connectés uniquement)  
   → synchronisé via `POST /api/install-prompt/dismiss`  
   → permet de synchroniser le cookie si l'utilisateur change d'appareil.

## Alternative digest email

Pour les utilisateurs qui ne souhaitent pas installer l'app, le prompt propose un opt-in au digest hebdomadaire (envoi le mercredi). Ce digest est également disponible via `/parametres/notifications`.

- **Connectés** : PATCH `/api/preferences/notifications` → `{ digestEmail: { enabled: true } }`
- **Non-connectés** : form email + nom → POST `/api/newsletter/subscribe` (story 5.7)

## Analytics (Plausible)

| Événement                                | Déclencheur                            |
| ---------------------------------------- | -------------------------------------- |
| `iOS Install Prompt Shown`               | Bandeau affiché                        |
| `iOS Install Prompt Dismissed`           | Clic ✕                                 |
| `iOS Install Prompt Tutorial Opened`     | Clic "Voir comment"                    |
| `iOS Install Prompt Confirmed Installed` | Clic "C'est fait, j'ai installé"       |
| `Digest Opt-in From iOS Prompt`          | Clic "Digest email" ou soumission form |

## Limitations connues

- L'auto-détection "installé" n'est pas fiable : après clic sur "C'est fait", on pose un cookie mais on ne peut pas vérifier que l'app est vraiment installée. On fait confiance à l'utilisateur.
- En iPadOS 16.4+, le prompt fonctionne mais l'UX iPad est légèrement différente (bouton Partager en haut à droite). Les captures du tutorial montrent l'iPhone — acceptable en v1.
- Les versions iOS < 16.4 peuvent installer l'app mais n'auront pas les notifications push. Le message reste pertinent ("meilleure expérience"), mais `supportsPushAfterInstall` renverra `false` dans `detectPlatform()`.

## ADR : Pourquoi pas de prompt natif Android

**Décision** : ne pas implémenter de prompt d'installation custom Android dans cette story.

**Raison** : Android Chrome implémente `beforeinstallprompt` et affiche son propre mini-banner natif (A2HS). Ce banner est optimisé par Google, respecte les critères d'éligibilité (Service Worker, manifest, HTTPS, visites multiples), et s'affiche déjà sans notre intervention. Ajouter notre propre UI créerait deux prompts concurrents, confus pour l'utilisateur.

**Conséquence** : si une story future souhaite un prompt Android custom (contrôle du timing, branding), elle devra capturer `beforeinstallprompt` via `event.preventDefault()`, stocker l'event, et afficher notre UI au moment opportun — puis `event.prompt()` pour déclencher le prompt natif.
