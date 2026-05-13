# API — Feuille paroissiale

Endpoint public pour distribuer les feuilles paroissiales PDF.

## Base URL

```
https://nimes-sud.catholique.fr/api/feuille/{paroisse}
```

## Méthodes

- `GET` — Télécharger / afficher le PDF
- `HEAD` — Vérifier l'existence et les headers (ETag)
- `OPTIONS` — CORS preflight

## Paramètres de chemin

| Paramètre  | Valeurs possibles                                                                    |
| ---------- | ------------------------------------------------------------------------------------ |
| `paroisse` | `bethleem`, `notre-dame-des-enfants`, `caissargues`, `saint-pierre`, `saint-cesaire` |

## Query params

| Param      | Type       | Requis | Description                                                          |
| ---------- | ---------- | ------ | -------------------------------------------------------------------- |
| `week`     | `yyyy-Www` | Non    | Semaine ciblée (défaut = semaine courante)                           |
| `download` | `1`        | Non    | Force le téléchargement (`attachment`) au lieu de l'affichage inline |
| `version`  | `integer`  | Non    | Réservé (historique) — ignoré pour l'instant                         |

## Headers requête

| Header              | Description                               |
| ------------------- | ----------------------------------------- |
| `If-None-Match`     | ETag connu → retourne `304` si inchangé   |
| `If-Modified-Since` | Date HTTP → retourne `304` si non modifié |

## Headers réponse (200)

```http
Content-Type: application/pdf
Content-Length: 256000
Content-Disposition: inline; filename="feuille-paroissiale-bethleem-2026-W20.pdf"
ETag: "d41d8cd98f00b204e9800998ecf8427e"
Last-Modified: Mon, 12 May 2026 10:00:00 GMT
Cache-Control: public, max-age=300, s-maxage=600, stale-while-revalidate=86400
Vary: Accept-Encoding
Content-Security-Policy: sandbox
X-Robots-Tag: noindex, nofollow
X-Feuille-Week: 2026-W20
X-Feuille-Source: cdn
```

## Codes réponse

| Status | Body                                                                        | Description                                        |
| ------ | --------------------------------------------------------------------------- | -------------------------------------------------- |
| 200    | PDF bytes                                                                   | Succès                                             |
| 304    | (vide)                                                                      | Cache hit (`If-None-Match` ou `If-Modified-Since`) |
| 400    | `{"error":"INVALID_PARISH"}`                                                | Slug invalide                                      |
| 400    | `{"error":"INVALID_WEEK_FORMAT","expected":"yyyy-Www"}`                     | Format de semaine invalide                         |
| 404    | `{"error":"NOT_FOUND","message":"Feuille indisponible pour cette semaine"}` | PDF absent                                         |
| 429    | `{"error":"RATE_LIMITED"}`                                                  | Trop de requêtes (60/min/IP)                       |
| 503    | `{"error":"UPSTREAM_UNAVAILABLE"}`                                          | Supabase indisponible (retry après 60 s)           |

## Exemples curl

### Afficher la feuille de la semaine courante (inline)

```bash
curl -I "https://nimes-sud.catholique.fr/api/feuille/bethleem"
```

### Télécharger la feuille d'une semaine spécifique

```bash
curl -O -J "https://nimes-sud.catholique.fr/api/feuille/bethleem?week=2026-W20&download=1"
```

### Vérifier le cache (304)

```bash
curl -I \
  -H 'If-None-Match: "d41d8cd98f00b204e9800998ecf8427e"' \
  "https://nimes-sud.catholique.fr/api/feuille/bethleem?week=2026-W20"
```

## Intégration WordPress (diocèse)

Pour afficher un lien vers la feuille depuis le site du diocèse (nimes-catholique.fr) :

```html
<a href="https://nimes-sud.catholique.fr/api/feuille/bethleem"> Feuille paroissiale de Bethléem </a>
```

Le endpoint gère automatiquement :

- La semaine courante
- L'ouverture inline sur mobile (Safari Preview / Chrome PDF viewer)
- Le cache CDN (ETag)

## Notes

- Le PDF est **généré automatiquement** chaque semaine ; il n'existe pas de création manuelle.
- Les anciennes semaines restent accessibles via `?week=yyyy-Www` tant que le fichier est conservé en storage.
- Pas de streaming (taille ≤ 500 KB) ; le fichier entier est servi.
