# Hub `/parametres` — Architecture

## Vue d'ensemble

Le hub `/parametres` est la **navigation centrale** de toutes les préférences utilisateur. Il est implémenté comme un **Server Component pur** (zéro JS client hors micro-island logout) pour garantir un LCP instantané.

## Structure

```
app/(frontend)/parametres/
  page.tsx                    # Hub principal (Server Component)
  profil/page.tsx             # Story 6.1 — Profil
  notifications/page.tsx      # Story 5.4 — Notifications
  apparence/page.tsx          # Story 6.4 — Apparence (placeholder)
  calendriers/page.tsx        # Story 6.5 — Calendriers (placeholder)
  confidentialite/page.tsx    # Story 6.6 — Confidentialité (placeholder)
  compte/page.tsx             # Story 6.7 — Compte & données (placeholder)
  verification/page.tsx       # Story 6.9 — Vérification (placeholder)

components/parametres/
  settings-shell.tsx          # Layout commun sous-pages
  settings-section-card.tsx   # Carte navigable
  account-card.tsx            # Carte identitaire + logout
  state-badge.tsx             # Badge d'état (vert/orange/gris)

lib/parametres/
  summaries.ts                # 5 getters avec unstable_cache
```

## Indicateurs d'état (Summaries)

| Section         | Getter                         | Source de données                                                       |
| --------------- | ------------------------------ | ----------------------------------------------------------------------- |
| Profil          | `getProfileSummary`            | `utilisateurs.photoUrl`, `photoSaintSlug`, `verifie`, `paroisse`, `bio` |
| Notifications   | `getNotificationsSummary`      | `utilisateurs.notifPrefs`, `emailDigestOptIn`                           |
| Apparence       | `getAppearanceSummary`         | Story 6.4 (fallback: auto, 16px)                                        |
| Calendriers     | `getCalendarsSummary`          | Story 6.5 (fallback: 0)                                                 |
| Confidentialité | `getPrivacySummary`            | Story 6.6 (fallback: paroisse, true)                                    |
| Compte          | `getProfileSummary.isVerified` | `utilisateurs.verifie`                                                  |

### Cache

Chaque getter utilise `unstable_cache` avec `revalidate: 30`. L'invalidation se fera manuellement via `revalidateTag` dans les PATCH des sous-pages.

## Comportement état non-connecté

- Pas de redirect — la page est accessible publiquement
- Carte « Connecte-toi » affichée
- Les 6 cartes affichées en mode `opacity-50 pointer-events-none` avec `aria-disabled="true"`
- Pas de fuite PII dans le HTML

## Dépendances avec les stories 6.x

```
6.3 (Hub) ──→ 6.1 (Profil)
         ──→ 5.4 (Notifications) [déjà livré]
         ──→ 6.4 (Apparence)
         ──→ 6.5 (Calendriers)
         ──→ 6.6 (Confidentialité)
         ──→ 6.7 (Compte & données)
         ──→ 6.9 (Vérification)
```

## Recipe : ajouter une nouvelle section

1. Créer la page `app/(frontend)/parametres/<slug>/page.tsx` avec `<SettingsShell>`
2. Ajouter un getter dans `lib/parametres/summaries.ts` + export du type
3. Brancher le getter dans `app/(frontend)/parametres/page.tsx` via `Promise.all`
4. Créer le helper `get*Badge` dans le même fichier
5. Ajouter une `<SettingsSectionCard>` dans le groupe approprié
6. Écrire les tests (unit + integration + e2e)

## Notes

- Le composant `<VieParoisseToggle>` a été retiré du hub ; il sera déplacé vers `/parametres/confidentialite` en story 6.6.
- Le badge d'état est `aria-hidden="true"` car l'info est déjà dans l'`aria-label` du lien parent.
