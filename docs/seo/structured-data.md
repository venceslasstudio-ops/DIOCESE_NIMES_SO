# Structured Data (Schema.org)

## Types par route

| Route                           | Type(s) JSON-LD                          | Notes                                                          |
| ------------------------------- | ---------------------------------------- | -------------------------------------------------------------- |
| `/`                             | `Organization` + `WebSite`               | WebSite avec `potentialAction` SearchAction (future story 8.9) |
| `/paroisses/[slug]`             | `Church` + `BreadcrumbList`              | `PlaceOfWorship` en co-type                                    |
| `/annonces/[slug]`              | `Article` + `BreadcrumbList`             | `NewsArticle` potentiellement à l'avenir                       |
| `/prier/homelies/[slug]`        | `BlogPosting` + `BreadcrumbList`         | Champ `audio` avec `AudioObject`                               |
| `/communaute/calendrier`        | `BreadcrumbList`                         | Pas d'Event (liste, pas détail)                                |
| `/communaute/calendrier/[slug]` | `Event` + `BreadcrumbList`               | `EventCancelled` si annulé                                     |
| `/equipe`                       | `ItemList` (Person × N)                  | Story 7.10                                                     |
| `/equipe/[slug]`                | `Person` + `BreadcrumbList`              | Story 7.9 — pas d'email/téléphone                              |
| `/demarches`                    | `ItemList` + `FAQPage`                   | Story 7.7                                                      |
| `/demarches/[slug]`             | `Article` + `FAQPage` + `BreadcrumbList` | Story 7.8                                                      |
| `/vie-paroisse`                 | `ItemList` (minimal, sans PII)           | Noms masqués si pas consentement                               |

## Exemples complets

### Church

```json
{
  "@context": "https://schema.org",
  "@type": ["Church", "PlaceOfWorship"],
  "name": "Paroisse Bethléem — Nîmes",
  "url": "https://nimes-sud.catholique.fr/paroisses/bethleem",
  "address": {
    "@type": "PostalAddress",
    "addressLocality": "Nîmes",
    "postalCode": "30900",
    "addressCountry": "FR"
  },
  "geo": {
    "@type": "GeoCoordinates",
    "latitude": 43.836,
    "longitude": 4.35
  },
  "openingHoursSpecification": [
    {
      "@type": "OpeningHoursSpecification",
      "dayOfWeek": "Sunday",
      "opens": "10:00",
      "closes": "11:30"
    }
  ],
  "religion": "Catholic",
  "parentOrganization": {
    "@type": "ReligiousOrganization",
    "name": "Diocèse de Nîmes",
    "url": "https://www.nimes-catholique.fr"
  }
}
```

### Event

```json
{
  "@context": "https://schema.org",
  "@type": "Event",
  "name": "Messe dominicale",
  "startDate": "2026-05-15T18:30:00+02:00",
  "endDate": "2026-05-15T19:30:00+02:00",
  "location": { "@type": "Place", "name": "Église Saint-Pierre" },
  "eventStatus": "https://schema.org/EventScheduled",
  "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
  "isAccessibleForFree": true
}
```

## Validation

1. [Google Rich Results Test](https://search.google.com/test/rich-results) — manuel post-déploiement preview
2. [Schema.org Validator](https://validator.schema.org/) — manuel

## Limites connues

- Pas d'image OG dynamique générée à la volée (potentiel Epic 9 ou 7-A)
- `EventSeries` / `subEvent` non implémenté pour les RRULE (peut être ajouté si besoin)
