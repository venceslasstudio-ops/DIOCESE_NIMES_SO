import type { Utilisateur } from '@/payload-types'

const makeUser = (overrides: Partial<Utilisateur>): Utilisateur =>
  ({
    id: 1,
    email: 'user@example.com',
    role: 'utilisateur',
    supabase_uid: 'sb-uid-1',
    updatedAt: '2024-01-01T00:00:00.000Z',
    createdAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  }) as Utilisateur

export const fixtureSuperAdmin = makeUser({
  id: 1,
  email: 'admin@nimes-sud.catholique.fr',
  role: 'super-admin',
  supabase_uid: 'sb-uid-admin',
})

export const fixturePretre = makeUser({
  id: 2,
  email: 'pretre@nimes-sud.catholique.fr',
  role: 'pretre',
  supabase_uid: 'sb-uid-pretre',
})

export const fixtureContributeur = makeUser({
  id: 3,
  email: 'contrib@nimes-sud.catholique.fr',
  role: 'contributeur',
  supabase_uid: 'sb-uid-contrib',
  paroissesContrib: [
    { id: 1, slug: 'bethleem', nom: 'Bethléem' },
  ] as Utilisateur['paroissesContrib'],
})

export const fixtureMod = makeUser({
  id: 4,
  email: 'mod@nimes-sud.catholique.fr',
  role: 'moderateur',
  supabase_uid: 'sb-uid-mod',
})

export const fixtureVerifie = makeUser({
  id: 5,
  email: 'verifie@example.com',
  role: 'utilisateur-verifie',
  supabase_uid: 'sb-uid-verifie',
})

export const fixtureUtilisateur = makeUser({
  id: 6,
  email: 'user@example.com',
  role: 'utilisateur',
  supabase_uid: 'sb-uid-user',
})

export const fixtureAllUsers = [
  fixtureSuperAdmin,
  fixturePretre,
  fixtureContributeur,
  fixtureMod,
  fixtureVerifie,
  fixtureUtilisateur,
]
