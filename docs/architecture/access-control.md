# Access Control — Matrice rôles × actions

Modèle de permissions de la plateforme.
Implémenté dans l'access control Payload de chaque collection.

## Matrice rôles × actions

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'fontSize': '13px'}}}%%
block-beta
  columns 8
  R["Rôle"]
  A1["Lire\ncontenu\npublic"]
  A2["Commenter\n/ réagir"]
  A3["Créer\nannonce\n(sa paroisse)"]
  A4["Publier\ndirectement"]
  A5["Publier\ntoutes\nparoisses"]
  A6["Modérer\ncomptes"]
  A7["Gérer\nrôles"]

  utilisateur["utilisateur"]:1
  u1["✅"]:1
  u2["❌"]:1
  u3["❌"]:1
  u4["❌"]:1
  u5["❌"]:1
  u6["❌"]:1
  u7["❌"]:1

  verifie["utilisateur-verifie"]:1
  v1["✅"]:1
  v2["✅"]:1
  v3["❌"]:1
  v4["❌"]:1
  v5["❌"]:1
  v6["❌"]:1
  v7["❌"]:1

  contrib["contributeur"]:1
  c1["✅"]:1
  c2["✅"]:1
  c3["✅ (draft)"]:1
  c4["❌"]:1
  c5["❌"]:1
  c6["❌"]:1
  c7["❌"]:1

  modo["modérateur"]:1
  m1["✅"]:1
  m2["✅"]:1
  m3["✅ (draft)"]:1
  m4["✅"]:1
  m5["❌"]:1
  m6["✅"]:1
  m7["❌"]:1

  pretre["prêtre"]:1
  p1["✅"]:1
  p2["✅"]:1
  p3["✅"]:1
  p4["✅"]:1
  p5["✅"]:1
  p6["❌"]:1
  p7["❌"]:1

  admin["super-admin"]:1
  a1["✅"]:1
  a2["✅"]:1
  a3["✅"]:1
  a4["✅"]:1
  a5["✅"]:1
  a6["✅"]:1
  a7["✅"]:1
```

## Description textuelle (source de vérité)

| Rôle                  | Lire public | Commenter / réagir | Créer contenu | Publier direct | Toutes paroisses | Modérer comptes | Gérer rôles |
| --------------------- | :---------: | :----------------: | :-----------: | :------------: | :--------------: | :-------------: | :---------: |
| `utilisateur`         |     ✅      |         ❌         |      ❌       |       ❌       |        ❌        |       ❌        |     ❌      |
| `utilisateur-verifie` |     ✅      |         ✅         |      ❌       |       ❌       |        ❌        |       ❌        |     ❌      |
| `contributeur`        |     ✅      |         ✅         |  ✅ (draft)   |       ❌       | ❌ (sa paroisse) |       ❌        |     ❌      |
| `moderateur`          |     ✅      |         ✅         |  ✅ (draft)   |       ✅       |        ❌        |       ✅        |     ❌      |
| `pretre`              |     ✅      |         ✅         |      ✅       |       ✅       |        ✅        |       ❌        |     ❌      |
| `super-admin`         |     ✅      |         ✅         |      ✅       |       ✅       |        ✅        |       ✅        |     ✅      |

## Flow de vérification (Payload access control)

```mermaid
flowchart TD
    A[Requête sur une collection] --> B{Utilisateur connecté ?}
    B -- Non --> C[read: true / write: false\nselon collection]
    B -- Oui --> D{Rôle = super-admin\nou pretre ?}
    D -- Oui --> E[Accès complet\ntoutes paroisses]
    D -- Non --> F{Rôle = contributeur\nou moderateur ?}
    F -- Non --> G[Lecture seule\nsi utilisateur-verifie]
    F -- Oui --> H{Document a un champ\nparoisses ?}
    H -- Non --> I[Accès selon rôle\nglobal]
    H -- Oui --> J{Utilisateur est lié\nà une des paroisses\ndu document ?}
    J -- Non --> K[Accès refusé]
    J -- Oui --> L{Rôle = moderateur ?}
    L -- Oui --> M[Lecture + écriture\n+ publication]
    L -- Non --> N[Lecture + écriture\nen draft uniquement]
```

## Vérification du compte (flow modérateur)

```mermaid
stateDiagram-v2
    [*] --> Inscription : Créer un compte
    Inscription --> utilisateur : Rôle par défaut
    utilisateur --> utilisateur_verifie : Modérateur valide le compte
    utilisateur --> utilisateur_verifie : Code QR inauguration (auto)
    utilisateur_verifie --> contributeur : Affectation par super-admin
    utilisateur_verifie --> moderateur : Affectation par super-admin
    utilisateur_verifie --> pretre : Affectation par super-admin
```

## Implémentation

L'access control est défini dans chaque fichier de collection (`collections/*.ts`).
Voir [ARCHITECTURE_DECISIONS.md — ADR-05](../../ARCHITECTURE_DECISIONS.md) pour la décision initiale.

Exemple de pattern utilisé :

```typescript
// collections/Annonces.ts
access: {
  read: () => true,
  create: ({ req: { user } }) => {
    if (!user) return false
    if (user.role === 'super-admin' || user.role === 'pretre') return true
    return user.role === 'contributeur' || user.role === 'moderateur'
  },
  update: ({ req: { user } }) => {
    if (!user) return false
    if (user.role === 'super-admin' || user.role === 'pretre') return true
    if (user.role === 'moderateur') return true
    // contributeur : seulement ses propres documents, dans ses paroisses
    return { auteur: { equals: user.id } }
  },
  delete: ({ req: { user } }) => {
    return user?.role === 'super-admin' || user?.role === 'pretre'
  },
}
```

## Couche additionnelle : Privacy Preferences (story 6.6)

L'access control Payload (RBAC + paroisse) est complété par une couche de **préférences utilisateur** qui filtre la visibilité et les interactions :

| Couche             | Où ?                                                | Quoi ?                                         |
| ------------------ | --------------------------------------------------- | ---------------------------------------------- |
| **RBAC**           | `collections/*.ts` access                           | Qui peut lire/écrire la collection             |
| **Multi-paroisse** | `collections/*.ts` access + `lib/payload/access.ts` | Restriction par champ `paroisse`               |
| **Privacy**        | `lib/privacy/can-see-profile.ts`                    | Restriction par `profileVisibility`            |
| **Block**          | `lib/blocked/is-blocked.ts`                         | Restriction symétrique entre deux utilisateurs |

### Ordre de vérification

Quand un serveur affiche un profil ou permet une interaction :

1. **RBAC** : l'utilisateur est-il authentifié ? Rôle suffisant ?
2. **Multi-paroisse** : le document appartient-il à une paroisse accessible ?
3. **Privacy** : `canSeeProfile(viewer, target)` — la visibilité du profil le permet-elle ?
4. **Block** : `isBlocked(viewer.id, target.id)` — y a-t-il un blocage actif ?

Si une couche refuse, les couches suivantes ne sont pas évaluées (short-circuit).

### Exemple : affichage d'un auteur dans un commentaire

```ts
// Server Component
const canSee = canSeeProfile(currentUser, author)
const blocked = await isBlocked(currentUser?.id, author.id)
if (!canSee || blocked) {
  return <span>Profil privé</span>
}
return <AuthorCard user={author} />
```

### Bypass

Les **modérateurs** et **super-admins** bypassent les couches Privacy et Block (mais pas le RBAC de base). C'est nécessaire pour la modération : un modérateur doit pouvoir voir un profil privé ou lire un message entre deux utilisateurs bloqués.
