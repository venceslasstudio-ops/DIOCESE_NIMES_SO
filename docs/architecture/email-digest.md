# Architecture — Email digest hebdomadaire

## Vue d'ensemble

Le digest hebdomadaire résume les nouveautés paroissiales dans un email React Email rendu côté serveur. La story 5.5 couvre la composition, le rendu, la prévisualisation et la validation humaine. Le déclenchement cron et l'envoi final restent délégués aux stories 5.9 et 5.10.

## Flux

```mermaid
sequenceDiagram
    participant Admin as Admin / Prêtre
    participant API as /api/digest/preview
    participant Payload as Payload CMS
    participant Composer as composeDigest()
    participant Renderer as renderDigest()
    participant Email as DigestWeekEmail

    Admin->>API: POST weekISO, recipientId
    API->>Payload: charge utilisateur destinataire
    API->>Composer: composeDigest(payload, weekISO)
    Composer->>Payload: requêtes annonces, événements, homélies, missions, intentions, vie paroisse
    Composer-->>API: DigestSnapshot global
    API->>Renderer: renderDigest(snapshot, recipient)
    Renderer->>Renderer: filtre par paroisses suivies + UTM + HMAC unsubscribe
    Renderer->>Email: React Email
    Renderer-->>API: subject, preheader, html, text
    API-->>Admin: aperçu sans envoi
```

## Modèle `DigestRuns`

Collection Payload : `digest-runs`.

| Champ               | Rôle                                                                                     |
| ------------------- | ---------------------------------------------------------------------------------------- |
| `weekISO`           | Semaine ISO unique, ex. `2026-W19`                                                       |
| `composedAt`        | Date de composition                                                                      |
| `validatedAt`       | Date de validation humaine                                                               |
| `sentAt`            | Date d'envoi final                                                                       |
| `status`            | `composing`, `awaiting_validation`, `validated`, `sending`, `sent`, `cancelled`, `error` |
| `validatedBy`       | Utilisateur staff ayant validé                                                           |
| `cancelledReason`   | Motif d'annulation                                                                       |
| `recipientsCount`   | Nombre de destinataires prévus                                                           |
| `successCount`      | Envois réussis                                                                           |
| `errorCount`        | Erreurs d'envoi                                                                          |
| `previewSnapshot`   | Snapshot JSON rejouable                                                                  |
| `pilotRecipientIds` | Groupe pilote pour story 5.9                                                             |

Accès : lecture `super-admin`, `pretre`, `moderateur`; création/mise à jour `super-admin`; suppression interdite.

## Snapshot global + rendu personnalisé

La composition produit un snapshot global par semaine, puis `renderDigest()` filtre au rendu selon `recipient.followedParoisseSlugs`.

Décision : snapshot global + personnalisation render-time.

Avantages :

- une seule composition DB par run ;
- snapshot stable et rejouable ;
- filtrage mémoire rapide par destinataire ;
- pas de stockage HTML par utilisateur.

Limites :

- le snapshot contient toutes les paroisses avant filtrage ;
- les sections globales doivent rester bornées par `DIGEST_LIMITS`.

## Rendu email

Template : `emails/digest-week.tsx`.

Ordre des sections :

1. salutation ;
2. vie de la paroisse ;
3. annonces ;
4. événements ;
5. homélies ;
6. missions ;
7. intentions ;
8. footer RGPD/CAN-SPAM.

Le rendu HTML est vérifié par `pnpm email:check` et le test snapshot. La fixture actuelle rend environ 9 kB, sous la limite Gmail de 102 kB.

## Sécurité

- `/api/digest/preview` est réservé `super-admin` et `pretre` avec rate-limit KV.
- Le désabonnement utilise `HMAC-SHA256(DIGEST_UNSUBSCRIBE_SECRET, userId:weekISO)` et `timingSafeEqual`.
- Le endpoint `/api/digest/unsubscribe` désactive `emailDigestOptIn` et `notifPrefs.digestEmail.enabled`.
- Le contenu texte est réduit/sanitisé à la composition.
- Le rendu ajoute les paramètres UTM sans exposer d'email ou de données tierces.

## Fichiers clés

- `collections/DigestRuns.ts`
- `lib/notifications/compose-digest.ts`
- `lib/notifications/render-digest.ts`
- `lib/notifications/digest-recipients.ts`
- `emails/digest-week.tsx`
- `app/api/digest/preview/route.ts`
- `app/api/digest/unsubscribe/route.ts`
- `app/(payload)/admin/digest/page.tsx`
