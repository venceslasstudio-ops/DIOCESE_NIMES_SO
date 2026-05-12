# Horaires et messes — Architecture

## Vue d'ensemble

Le système de détection de la prochaine messe (`getNextMass`) calcule en temps réel la prochaine célébration pour une paroisse donnée (ou pour toutes les paroisses), en combinant :

1. Les **horaires hebdomadaires** stockés dans la collection `paroisses` (été / hiver).
2. Les **événements spéciaux** de la collection `evenements` (catégorie `messe`, statut `published`).
3. Les **annulations** (événements catégorie `messe`, statut `annule`).
4. Le **calendrier liturgique** pour détecter automatiquement les solennités, premier vendredi, vigile pascale, etc.

## Schéma de données

### Horaires hebdomadaires (Paroisse)

```ts
interface Horaires {
  samedi?: string | null // "HH:MM"
  dimanche?: string | null // "HH:MM"
  semaine: Array<{ jour: JourSemaine; heure: string }>
}
```

Validé par Zod (`lib/validation/horaires.ts`).

### NextMassInfo

```ts
interface NextMassInfo {
  paroisseSlug: string
  paroisseNom: string
  paroisseCouleur: string | null
  paroisseLat: number | null
  paroisseLng: number | null
  paroisseAdresse: string | null
  dateTime: string // ISO 8601 avec offset Europe/Paris
  source: 'regulier' | 'special'
  label: string
  eventSlug: string | null
  couleurLiturgique: CouleurLiturgique | null
  fete: string | null
  imminent: boolean // dans les 90 min
  finished: boolean // terminée (durée typique 75 min)
}
```

## Algorithme `getNextMass`

```
┌─────────────────────────────────────────────────────────────┐
│  1. Récupère les paroisses (cache 1h via unstable_cache)   │
├─────────────────────────────────────────────────────────────┤
│  2. Récupère les événements spéciaux et annulations      │
│     dans la fenêtre [now, now + 14 jours]                │
├─────────────────────────────────────────────────────────────┤
│  3. Pour chaque paroisse :                                │
│     a. Sélectionne horairesEte ou horairesHiver           │
│     b. Étend sur 14 jours → liste de MassCandidate        │
│     c. Filtre les annulations (±5 min)                     │
│     d. Détecte fêtes / cas spéciaux                        │
├─────────────────────────────────────────────────────────────┤
│  4. Ajoute les événements spéciaux Payload                 │
├─────────────────────────────────────────────────────────────┤
│  5. Surcharge : spécial chevauche régulier (±30 min)       │
│     → supprime le régulier                                 │
├─────────────────────────────────────────────────────────────┤
│  6. Trie par dateTime croissant                            │
│     → retourne le premier non-finished                   │
└─────────────────────────────────────────────────────────────┘
```

## Détection automatique des cas spéciaux

| Cas                   | Détection                                    | Label                       | Couleur      |
| --------------------- | -------------------------------------------- | --------------------------- | ------------ |
| Premier vendredi      | `date.getDay() === 5 && date.getDate() <= 7` | "Messe du premier vendredi" | —            |
| Vigile pascale        | Samedi avant Pâques (Computus)               | "Vigile pascale"            | blanc        |
| Nuit de Noël          | 24 décembre                                  | "Messe de la nuit de Noël"  | blanc        |
| Solennité sur horaire | `feast.solennite === true`                   | nom de la solennité         | couleur fête |

### Fêtes détectées automatiquement

**Fixes** : Noël (25/12), Toussaint (1/11), Assomption (15/8), Immaculée Conception (8/12), Épiphanie (6/1), Sainte Marie Mère de Dieu (1/1).

**Mobiles** (basées sur Pâques via algorithme de Meeus/Jones/Butcher) :

- Pâques (dimanche)
- Ascension (+39 jours)
- Pentecôte (+49 jours)
- Sainte Famille (dimanche 26–30 déc)

## Politique fuseau horaire

Tous les calculs sont en **Europe/Paris**. Le helper `lib/horaires/paris-time.ts` fournit :

- `getParisWeekday(d)` : jour de la semaine en Europe/Paris
- `getParisOffsetMinutes(d)` : décalage UTC (+60 ou +120)
- `makeParisDate(year, month, day, hour, minute)` : construit un Date UTC correspondant

Pas de dépendance `date-fns-tz` — le code fait ~1 kB et couvre les besoins exacts du projet.

## Politique de cache

- `fetchAllParoisses` : `unstable_cache`, tag `paroisses`, durée par défaut Next.js.
- `fetchSpecialEvents` / `fetchCancellationEvents` : `unstable_cache`, tag `evenements`, revalidate 60s.
- Endpoint `/api/horaires/next-mass` : `Cache-Control: public, s-maxage=60, stale-while-revalidate=300`.

## Composant client `<NextMassCountdown>`

- Tick adaptatif : 60s (>1h), 5s (≤1h), 1s (≤5min).
- 1 seul refresh fetch au T0+75min (pas de polling).
- `aria-live="polite"` uniquement aux paliers (1h, 30min, 5min, "en cours").
- `prefers-reduced-motion` désactive les transitions opacity.
