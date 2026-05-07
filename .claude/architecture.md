# architecture.md — Paroisse Nîmes Sud-Ouest

## Vue d'ensemble

Application monolithique Next.js 15 (App Router) avec Payload CMS v3 embarqué, connectée à une base PostgreSQL Supabase et déployée sur Cloudflare Pages.

```
┌─────────────────────────────────────────────────┐
│                 Cloudflare Pages                │
│          (CDN mondial, Workers, gratuit)         │
│                                                 │
│  ┌───────────────────────────────────────────┐  │
│  │           Next.js 15 App Router           │  │
│  │                                           │  │
│  │  ┌─────────────┐  ┌──────────────────┐   │  │
│  │  │  Frontend    │  │  Payload CMS v3  │   │  │
│  │  │  (frontend)/ │  │  (payload)/admin │   │  │
│  │  │              │  │                  │   │  │
│  │  │  5 onglets   │  │  Collections     │   │  │
│  │  │  PWA + SW    │  │  Access Control  │   │  │
│  │  │  Liquid Glass│  │  Lexical Editor  │   │  │
│  │  └──────┬───────┘  └────────┬─────────┘   │  │
│  │         │                   │             │  │
│  │         └─────────┬─────────┘             │  │
│  │                   │                       │  │
│  │            ┌──────▼──────┐                │  │
│  │            │   API Routes │                │  │
│  │            │  /api/aelf   │                │  │
│  │            │  /api/cal    │                │  │
│  │            │  /api/push   │                │  │
│  │            │  /api/webhook│                │  │
│  │            └──────┬──────┘                │  │
│  └───────────────────┼───────────────────────┘  │
└──────────────────────┼──────────────────────────┘
                       │
          ┌────────────┼────────────┐
          │            │            │
   ┌──────▼──────┐ ┌──▼───┐ ┌─────▼─────┐
   │  Supabase   │ │ AELF │ │ WordPress │
   │  PostgreSQL │ │ API  │ │ Diocèse   │
   │  Auth       │ │      │ │ REST API  │
   │  Storage    │ │      │ │           │
   │  Realtime   │ │      │ │           │
   └─────────────┘ └──────┘ └───────────┘
```

## Décisions d'architecture (ADR)

### ADR-01 : Next.js App Router + Payload CMS embarqué

**Contexte** : Le projet nécessite un CMS pour des contributeurs non-techniques et une webapp performante mobile-first.

**Décision** : Payload CMS v3 embarqué dans Next.js via l'adapter natif. Un seul process, un seul déploiement, une seule codebase.

**Alternatives rejetées** :
- Strapi (serveur séparé, coût d'hébergement, admin non customisable, multi-tenant complexe)
- CMS custom from scratch (risque UX, temps de développement)
- Sanity (Content Lake propriétaire, coûteux à l'échelle)

**Conséquences** : Payload utilise la même base PostgreSQL que l'app. Les collections Payload sont les tables de la DB. L'admin vit sur `/admin`.

### ADR-02 : Supabase comme backend-as-a-service

**Contexte** : Budget 0€/mois, besoin d'auth, stockage fichiers, et données temps réel pour les notifications.

**Décision** : Supabase free tier (500 Mo DB, 1 Go storage, 50k MAU auth, Realtime inclus).

**Conséquences** : Payload utilise l'adapter PostgreSQL pointé vers Supabase. L'auth est gérée par Supabase Auth (email + Google). Le storage Supabase sert pour les uploads Payload (images, audio, PDF).

### ADR-03 : Cloudflare Pages

**Contexte** : Bande passante illimitée gratuite, CDN mondial, support Next.js via adapter.

**Décision** : Cloudflare Pages avec `@cloudflare/next-on-pages`.

**Conséquences** : Certaines features Next.js (ISR incrémental, middleware complexe) nécessitent des ajustements. Les API routes tournent sur Cloudflare Workers (100k requêtes/jour gratuit). Les images statiques sont servies via le CDN.

### ADR-04 : Navbar Liquid Glass persistante

**Contexte** : La navbar doit rester stable entre les navigations, sans re-render ni flash.

**Décision** : La navbar est dans le `app/layout.tsx` racine. Le contenu des onglets est rendu via des routes parallèles ou des segments imbriqués. Les transitions utilisent le client-side routing de Next.js App Router.

**Conséquences** : Le WebGL shader n'est initialisé qu'une fois. Le fallback CSS est activé si WebGL n'est pas supporté. Chaque onglet est un segment de route chargé à la demande (code splitting automatique).

### ADR-05 : Cloisonnement multi-paroisse via Access Control Payload

**Contexte** : 5 paroisses avec du contenu propre et du contenu partagé. Les contributeurs ne doivent modifier que le contenu de leur(s) paroisse(s).

**Décision** : Chaque collection Payload avec du contenu paroissial a un champ `paroisses` (relation many-to-many). L'access control vérifie que l'utilisateur connecté a les droits sur au moins une des paroisses du document.

**Schéma d'access** :
```typescript
access: {
  read: () => true, // Public en lecture
  create: ({ req: { user } }) => {
    if (!user) return false
    if (user.role === 'super-admin' || user.role === 'pretre') return true
    return user.role === 'contributeur'
  },
  update: ({ req: { user } }) => {
    if (!user) return false
    if (user.role === 'super-admin' || user.role === 'pretre') return true
    // Contributeur : seulement ses paroisses
    return {
      'paroisses.slug': { in: user.paroisses.map(p => p.slug) }
    }
  }
}
```

### ADR-06 : Sync WordPress diocèse via hooks + cron

**Contexte** : Les événements créés dans l'app doivent apparaître sur le calendrier WordPress de nimes-catholique.fr.

**Décision** : Hook Payload `afterChange` sur la collection `Evenements` qui push vers l'API REST WordPress (`/wp-json/wp/v2/`). Court terme : script cron quotidien. Long terme : webhook bidirectionnel avec l'agence Hybride Conseil.

**Conséquences** : Nécessite un token d'auth WordPress. Le mapping des champs événement → post WP doit être documenté. Le cron peut tourner sur un Cloudflare Worker scheduled.

## Schéma de données

### Collection : Paroisses
```
paroisses
├── id              UUID (PK)
├── nom             string (required)
├── slug            string (unique, index)
├── adresse         string
├── telephone       string
├── email           string
├── photo_couv      relation → medias
├── couleur         string (hex)
├── horaires_ete    JSON { samedi?: string, dimanche?: string, semaine?: { jour: string, heure: string }[] }
├── horaires_hiver  JSON (même structure)
├── adoration       string
├── confession      string
├── coordonnees_gps { lat: number, lng: number }
├── createdAt       timestamp
└── updatedAt       timestamp
```

### Collection : Annonces
```
annonces
├── id              UUID (PK)
├── titre           string (required)
├── contenu         richText (Lexical)
├── extrait         string (auto-généré ou manuel)
├── image           relation → medias
├── categorie       select [liturgie, solidarite, jeunesse, evenements, travaux, vie-paroisse]
├── paroisses       relation[] → paroisses (required, multi-select)
├── auteur          relation → utilisateurs
├── date_expiration date (nullable)
├── status          select [draft, published] (Payload draft system)
├── reactions       JSON { peace: number, prayer: number, love: number, faith: number }
├── createdAt       timestamp
└── updatedAt       timestamp
```

### Collection : Homelies
```
homelies
├── id              UUID (PK)
├── titre           string (required)
├── contenu         richText (Lexical)
├── audio           relation → medias (nullable)
├── pretre          relation → utilisateurs (where role = pretre)
├── paroisse        relation → paroisses
├── date_messe      date
├── reactions       JSON
├── createdAt       timestamp
└── updatedAt       timestamp
```

### Collection : Evenements
```
evenements
├── id              UUID (PK)
├── titre           string (required)
├── description     richText (Lexical)
├── date_debut      datetime (required)
├── date_fin        datetime
├── recurrence      JSON (nullable) { type: daily|weekly|monthly, interval: number, until: date }
├── paroisses       relation[] → paroisses
├── lieu            string
├── lieu_gps        { lat: number, lng: number }
├── places          number (nullable — si limité)
├── inscription     boolean
├── inscrits        relation[] → utilisateurs
├── categorie       select [messe, catechese, reunion, kermesse, pelerinage, concert, formation, autre]
├── wp_synced       boolean (flag de sync WordPress)
├── wp_post_id      number (nullable — ID du post WP correspondant)
├── createdAt       timestamp
└── updatedAt       timestamp
```

### Collection : Intentions de prière
```
intentions_priere
├── id              UUID (PK)
├── texte           string (required)
├── auteur          relation → utilisateurs
├── paroisse        relation → paroisses
├── visibilite      select [privee, publique]
├── source          select [paroissien, paroisse]
├── statut          select [en_attente, validee, refusee]
├── createdAt       timestamp
└── updatedAt       timestamp
```

### Collection : Groupes
```
groupes
├── id              UUID (PK)
├── nom             string (required)
├── description     richText (Lexical)
├── paroisse        relation → paroisses
├── responsable     relation → utilisateurs
├── membres         relation[] → utilisateurs
├── image           relation → medias
├── documents       relation[] → medias
├── contact         string
├── createdAt       timestamp
└── updatedAt       timestamp
```

### Collection : Missions (bénévolat)
```
missions
├── id              UUID (PK)
├── titre           string (required)
├── description     richText (Lexical)
├── paroisse        relation → paroisses
├── competences     string[]
├── urgence         select [normale, urgente]
├── date            date (nullable)
├── volontaires     relation[] → utilisateurs
├── statut          select [ouverte, pourvue, annulee]
├── createdAt       timestamp
└── updatedAt       timestamp
```

### Collection : Vie de la paroisse
```
vie_paroisse
├── id              UUID (PK)
├── type            select [deces, mariage, bapteme]
├── nom             string (required)
├── date            date (required)
├── paroisse        relation → paroisses
├── message         string (nullable)
├── createdAt       timestamp
└── updatedAt       timestamp
```

### Collection : Utilisateurs
```
utilisateurs
├── id              UUID (PK)
├── nom             string (required)
├── email           string (unique, required)
├── photo           relation → medias (nullable — saint par défaut)
├── photo_defaut    string (slug du saint choisi)
├── paroisse        relation → paroisses (paroisse principale)
├── role            select [super-admin, pretre, contributeur, moderateur, utilisateur-verifie, utilisateur]
├── paroisses_contrib relation[] → paroisses (pour les contributeurs multi-paroisses)
├── bio             string (nullable)
├── champs_custom   JSON (champs facultatifs)
├── verifie         boolean (default false)
├── supabase_uid    string (lien avec Supabase Auth)
├── push_subscription JSON (Web Push subscription)
├── notif_prefs     JSON { annonces: boolean, homelies: boolean, evenements: boolean, communaute: boolean, benevolat: boolean }
├── createdAt       timestamp
└── updatedAt       timestamp
```

## Flux d'authentification

```
1. Utilisateur clique "Se connecter"
2. Supabase Auth → email magic link OU Google OAuth
3. Callback → création/mise à jour de l'utilisateur dans la collection Payload
4. Session Supabase stockée côté client (cookie httpOnly)
5. Payload vérifie le token Supabase pour l'accès admin
6. Rôle par défaut : "utilisateur" (non vérifié, lecture seule)
7. Un modérateur vérifie le compte → passe en "utilisateur-verifie"
8. Option : code QR d'inauguration → vérification automatique
```

## API Routes

| Route | Méthode | Description |
|-------|---------|-------------|
| `/api/aelf/lectures` | GET | Proxy cache AELF — lectures du jour (cache 24h) |
| `/api/aelf/saint` | GET | Saint du jour (cache 24h) |
| `/api/calendar/:paroisse.ics` | GET | Flux iCalendar dynamique par paroisse |
| `/api/calendar/liturgique.ics` | GET | Calendrier liturgique iCal |
| `/api/push/subscribe` | POST | Enregistrer une subscription Web Push |
| `/api/push/send` | POST | Envoyer une notification (appelé par les hooks Payload) |
| `/api/webhook/wp-sync` | POST | Webhook pour la sync bidirectionnelle WordPress |
| `/api/newsletter/send` | POST | Déclencher l'envoi de la newsletter hebdo via Resend |
| `/api/feuille/:paroisse` | GET | Télécharger la feuille paroissiale PDF auto-générée |

## Service Worker

```
Cache Strategy :
├── App Shell (HTML, CSS, JS)     → Cache First (mise à jour en background)
├── Lectures du jour              → Stale While Revalidate
├── Horaires de messe             → Stale While Revalidate
├── Images                        → Cache First (max 50 Mo)
├── API calls dynamiques          → Network First
└── Push notifications            → Event listener dans le SW
```

## Monitoring

- **Uptime** : UptimeRobot (gratuit, check toutes les 5 min)
- **Erreurs** : Cloudflare Analytics (inclus) + console.error capturés
- **Performance** : Cloudflare Web Analytics (gratuit, intégré)
- **DB** : Dashboard Supabase (métriques de base gratuites)
- **Backup** : Supabase daily backup (gratuit) + export manuel mensuel recommandé
