# Privacy Draft — Mentions légales & RGPD

## Sous-traitants

### Sentry (Sentry Inc.)

- **Finalité** : monitoring d'erreurs, performance applicative, session replay masqué
- **Base légale** : intérêt légitime (Article 6.1.f RGPD) — assurer la stabilité et la sécurité de la plateforme
- **Données traitées** : stack traces techniques, métadonnées de requêtes (headers scrubbés, cookies supprimés), métriques de performance (Web Vitals), sessions replay anonymisées (texte masqué, inputs masqués)
- **Durée de conservation** : 90 jours (paramètre Sentry retention)
- **Localisation** : États-Unis (Sentry Inc.) — transfert encadré par clauses contractuelles types (DPA signé)
- **DPA** : [https://sentry.io/legal/dpa/](https://sentry.io/legal/dpa/)

**Note technique** : aucun cookie tracker n'est utilisé par Sentry. Seul un `replayId` anonyme est stocké en `localStorage` pour corréler les sessions replay.

### Autres sous-traitants

- **Plausible** : analytics anonymes (cookie-less), hébergé en EU
- **Supabase** : base de données + auth, hébergé en EU (aws-eu-west-3)
- **Resend** : emails transactionnels, hébergé aux US (transfert encadré)
- **Cloudflare** : CDN + edge workers, hébergement global
