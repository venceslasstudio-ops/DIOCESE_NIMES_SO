# Architecture — Profils publics Équipe (/equipe/[slug])

## Schéma Utilisateurs étendu

| Champ                      | Type                         | Default | Public | Éditeurs                                            |
| -------------------------- | ---------------------------- | ------- | ------ | --------------------------------------------------- |
| `publicProfile`            | `boolean`                    | `false` | Non    | super-admin, modérateur (UI profil self pour staff) |
| `jobTitle`                 | `string` (≤80)               | —       | Oui    | self, super-admin                                   |
| `slug`                     | `string` unique              | —       | Oui    | Auto (lock)                                         |
| `ordreAffichage`           | `number`                     | 100     | Oui    | super-admin, modérateur                             |
| `categoriePastorale`       | select                       | —       | Oui    | self                                                |
| `bioPublique`              | `textarea` (≤2000)           | —       | Oui    | self                                                |
| `dateOrdination`           | `date`                       | —       | Oui    | self                                                |
| `paroissesAffichagePublic` | relation `paroisses` hasMany | —       | Oui    | self                                                |

## Politique slug (lock)

- Généré **une seule fois** au moment où `publicProfile` passe de `false` à `true`.
- Hook `beforeChange` sur `Utilisateurs` (story 7.9).
- Le slug ne change **plus jamais**, même si le nom change (mariage, etc.).
- Changement manuel réservé à un super-admin (action rare, hors workflow normal).
- Unicité garantie par index `UNIQUE` DB + collision suffixe `-2`, `-3`...

## Politique liste blanche champs custom publics

Fichier source : `lib/profile/public-custom-fields.ts`

```ts
const PUBLIC_CUSTOM_FIELDS = [
  'competences',
  'disponibilites',
  'instagram',
  'mission_eap',
  'fonction_eap',
  'site_personnel',
] as const
```

- Seuls ces champs sont affichés sur le profil public.
- Téléphone personnel, adresse, etc. sont **masqués** par défaut.
- L'ajout d'un nouveau champ public nécessite une modification explicite de la whitelist + review.

## Politique contact (jamais d'email perso)

- Le profil public n'expose **jamais** `email` ni `telephone` personnels.
- Les CTA mailto/tel utilisent systématiquement ceux de la **paroisse**.
- Prêtre : « Joindre [prénom] via sa paroisse » → `mailto:paroisse.email`
- EAP/Diacre : « Écrire à l'équipe pastorale » → `mailto:paroisse.email?subject=Demande%20pour%20[prénom]`

## Workflow activation profil public + audit

1. Utilisateur staff (prêtre/contributeur/etc.) va sur `/parametres/profil`.
2. Coche « Rendre mon profil public sur /equipe ».
3. PATCH `/api/profile/me` avec `publicProfile: true`.
4. API vérifie le rôle (staff only) + sanitize `bioPublique`.
5. Collection hook `beforeChange` génère le `slug` si absent.
6. Audit log `profile.public_toggle` écrit avec old/new value.
7. Le profil est accessible sur `/equipe/[slug]`.

## Sécurité

- **Anti-IDOR** : `getBySlug` filtre toujours `publicProfile=true` côté serveur.
- **Anti-PII leak** : whitelist champs custom strict.
- **Suspension respectée** : `suspendedUntil > now` → 404.
- **Archivage** : `archived=true` → 404.
