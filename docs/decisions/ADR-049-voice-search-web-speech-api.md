# ADR-049 — Recherche vocale via Web Speech API navigateur-natif (vs Whisper serveur)

## Contexte

La story 8.10 requiert une recherche vocale inclusive pour les paroissiens âgés, en déplacement ou en situation de handicap moteur. Deux approches étaient envisageables :

1. **Web Speech API native du navigateur** — reconnaissance vocale côté client, sans appel serveur.
2. **Whisper API (OpenAI) ou Azure Speech** — reconnaissance vocale côté serveur via API tierce.

## Décision

Nous choisissons la **Web Speech API native du navigateur** (`window.SpeechRecognition` / `window.webkitSpeechRecognition`).

## Conséquences

### Positives

- **Zéro coût serveur** : pas d'appel API facturé à la minute.
- **Zéro latence réseau** : le traitement est local ou via les serveurs du navigateur (Chrome → Google), pas via nos serveurs.
- **RGPD-friendly** : aucune donnée vocale n'est envoyée à nos serveurs Paroisse Nîmes Sud-Ouest.
- **Simplicité technique** : aucune dépendance npm, aucun endpoint serveur dédié, aucun secret API à gérer.
- **Accessibilité immédiate** : le bouton micro apparaît dès que le navigateur supporte l'API.

### Négatives

- **Chrome envoie l'audio à Google** : comportement documenté du navigateur, pas une fuite de notre code. Nous informons l'utilisateur dans `/parametres/confidentialite`.
- **Compatibilité inégale** : Safari iOS/macOS et Chrome/Edge supportent bien ; Firefox ne supporte pas (bouton caché automatiquement).
- **Qualité de transcription variable** : dépend du navigateur et de la qualité réseau (pour Chrome).
- **Pas de personnalisation du modèle** : on ne peut pas entraîner sur le vocabulaire liturgique spécifique.

## Alternatives rejetées

### Whisper API (OpenAI)

- **Coût** : ~$0.006/min — négligeable à l'échelle mais coût récurrent.
- **RGPD** : envoyer la voix des fidèles à OpenAI nécessiterait un consentement explicite et une DPA (Data Processing Agreement), complexité contractuelle inutile pour le MVP.
- **Latence** : aller-retour réseau > traitement local/navigateur.

### Azure Speech Services

- Même problème RGPD/coût que Whisper.
- Ajoute une dépendance Microsoft et un secret `AZURE_SPEECH_KEY` à gérer.

### Modèle local (whisper.cpp)

- Bundle WASM/WebGPU très lourd (> 10 MB).
- Complexité d'intégration et de maintenance hors périmètre MVP.

## Références

- `components/search/use-voice-search.ts`
- `components/search/voice-search-button.tsx`
- `lib/voice-search/capability.ts`
- `docs/architecture/voice-search.md`
- Story 8.10
