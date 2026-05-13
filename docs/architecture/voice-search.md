# Recherche vocale (Voice Search)

## Vue d'ensemble

La recherche vocale est une fonctionnalité optionnelle et inclusive accessible via un bouton micro dans la barre de recherche (`SearchBar`). Elle repose entièrement sur la **Web Speech API** native du navigateur — aucune donnée audio n'est envoyée à nos serveurs.

## Architecture

```
lib/voice-search/capability.ts           — Détection capability (SSR-safe)
components/search/
  use-voice-search.ts                    — Hook cycle de vie SpeechRecognition
  voice-search-button.tsx                — Bouton micro (4 états visuels)
  search-bar.tsx                         — Intégration + bandeau + toast
app/(frontend)/parametres/confidentialite/
  privacy-settings-client.tsx            — Toggle on/off + info RGPD
```

## Web Speech API

### Compatibilité navigateurs

| Navigateur       | Support | Traitement audio         |
| ---------------- | ------- | ------------------------ |
| Chrome desktop   | ✅      | Serveurs Google Cloud    |
| Chrome Android   | ✅      | Serveurs Google Cloud    |
| Edge             | ✅      | Serveurs Google Cloud    |
| Safari iOS 14.5+ | ✅      | Local on-device          |
| Safari macOS     | ✅      | Local on-device          |
| Firefox          | ❌      | N/A (flag dev seulement) |

### Vie privée

- **Safari / Firefox** : traitement 100 % local sur l'appareil.
- **Chrome / Edge** : l'audio est envoyé temporairement aux serveurs Google Cloud Speech pour transcription. Ce comportement est documenté dans le code source de Chromium.
- **Notre plateforme** : aucune donnée audio n'est jamais envoyée à nos serveurs.

## Capabilities & Permissions

### `isSpeechRecognitionSupported()`

Vérifie `window.SpeechRecognition || window.webkitSpeechRecognition`. Retourne `false` en SSR (typeof window === 'undefined').

### `isMicPermissionAvailable()`

Utilise `navigator.permissions.query({ name: 'microphone' })` pour connaître l'état de la permission :

- `'granted'` — micro autorisé
- `'denied'` — micro refusé (bouton disparaît)
- `'prompt'` — pas encore demandé
- `'unknown'` — API permissions non supportée

## Cycle de vie du hook `useVoiceSearch`

```
start() ──► listening ──► result (interim) ──► result (final) ──► processing ──► idle
                │                │
                │                └─ onResult(transcript, false)
                │
                ├── error (no-speech/audio-capture/not-allowed/network) ──► error
                │
                └── timeout 30s max ──► auto-stop
```

### Timeouts

- **No-speech** : 8 secondes sans parole détectée → auto-stop avec erreur `no-speech`.
- **Max duration** : 30 secondes d'écoute max (anti-runaway batterie).

## États visuels du bouton micro

| État       | Icône       | Animation                   | ARIA                   |
| ---------- | ----------- | --------------------------- | ---------------------- |
| idle       | Mic outline | —                           | `aria-pressed="false"` |
| listening  | Mic filled  | `motion-safe:animate-pulse` | `aria-pressed="true"`  |
| processing | Loader2     | `animate-spin`              | —                      |
| error      | MicOff      | —                           | —                      |

Sous `prefers-reduced-motion`, le pulse devient une opacité statique (`opacity-70`).

## Intégration dans SearchBar

1. Clic micro en état `idle` → démarre l'écoute.
2. Clic micro en état `listening` → arrêt manuel.
3. Résultat `interim` → met à jour la valeur de l'input (visible utilisateur).
4. Résultat `final` → met l'input + déclenche la recherche (`router.push(/recherche?q=...)`).
5. Erreur → toast bref + disparition silencieuse si permission refusée.

## Toggle utilisateur

Dans `/parametres/confidentialite`, un switch **« Activer la recherche vocale »** contrôle la visibilité du bouton micro :

- Stockage : `localStorage` clé `voiceSearchEnabled` (défaut `true`).
- Si désactivé → le bouton micro n'est jamais rendu.

## Observabilité (Plausible)

- `Voice Search Triggered` — au clic démarrage.
- `Voice Search Completed` — au résultat final, props `{ qLen, success }`.
- `Voice Search Error` — à l'erreur, props `{ code }`.

## Tests

### Unit

- `lib/voice-search/capability.test.ts` — mock window/navigator.
- `components/search/use-voice-search.test.ts` — mock SpeechRecognition complet (start, stop, result, error, end, timers).
- `components/search/voice-search-button.test.tsx` — rendering conditionnel et ARIA.
- `components/search/search-bar-voice.test.tsx` — intégration bouton + bandeau.

### E2E

- `tests/e2e/voice-search.spec.ts` — injection mock SpeechRecognition via `page.evaluate`, fallback sans support, toggle settings.

## Limitations connues

- La reconnaissance vocale Chrome nécessite une connexion Internet (envoi audio à Google).
- Safari iOS est parfois capricieux avec les permissions micro en WebView / PWA.
- Le vocabulaire liturgique spécifique (noms de saints, termes canoniques) n'est pas personnalisable avec Web Speech API.
- Multilingue non supporté (fr-FR uniquement).

## Références

- [Web Speech API — MDN](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API)
- ADR-049 : `docs/decisions/ADR-049-voice-search-web-speech-api.md`
- Story 8.10 : `_bmad-output/implementation-artifacts/8-10-search-voice-web-speech.md`
