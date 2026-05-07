import { describe, it, expect } from 'vitest'
import {
  isSuperAdmin,
  isPretre,
  isContributeur,
  isModerateur,
  canPublish,
  canDraft,
  canModerate,
  isVerifie,
  isStaff,
  paroissesContribSlugs,
  canAccessParoisse,
  accessControlMultiParoisse,
  fieldSuperAdminOnly,
  fieldSuperAdminOrModerateur,
} from './access'

const u = (role: string | null = null, paroissesContrib?: unknown[]) =>
  ({ id: 1, role, paroissesContrib }) as never

describe('isSuperAdmin', () => {
  it('retourne true pour super-admin', () => {
    expect(isSuperAdmin(u('super-admin'))).toBe(true)
  })
  it('retourne false pour pretre', () => {
    expect(isSuperAdmin(u('pretre'))).toBe(false)
  })
  it('retourne false pour null', () => {
    expect(isSuperAdmin(null)).toBe(false)
  })
  it('retourne false pour undefined', () => {
    expect(isSuperAdmin(undefined)).toBe(false)
  })
  it('retourne false pour utilisateur basique', () => {
    expect(isSuperAdmin(u('utilisateur'))).toBe(false)
  })
  it('retourne false pour string vide', () => {
    expect(isSuperAdmin(u(''))).toBe(false)
  })
})

describe('isPretre', () => {
  it('retourne true pour pretre', () => {
    expect(isPretre(u('pretre'))).toBe(true)
  })
  it('retourne false pour super-admin', () => {
    expect(isPretre(u('super-admin'))).toBe(false)
  })
  it('retourne false pour null', () => {
    expect(isPretre(null)).toBe(false)
  })
  it('retourne false pour contributeur', () => {
    expect(isPretre(u('contributeur'))).toBe(false)
  })
  it('retourne false pour utilisateur', () => {
    expect(isPretre(u('utilisateur'))).toBe(false)
  })
  it('retourne false pour moderateur', () => {
    expect(isPretre(u('moderateur'))).toBe(false)
  })
})

describe('isContributeur', () => {
  it('retourne true pour contributeur', () => {
    expect(isContributeur(u('contributeur'))).toBe(true)
  })
  it('retourne false pour pretre', () => {
    expect(isContributeur(u('pretre'))).toBe(false)
  })
  it('retourne false pour null', () => {
    expect(isContributeur(null)).toBe(false)
  })
  it('retourne false pour super-admin', () => {
    expect(isContributeur(u('super-admin'))).toBe(false)
  })
  it('retourne false pour moderateur', () => {
    expect(isContributeur(u('moderateur'))).toBe(false)
  })
  it('retourne false pour utilisateur', () => {
    expect(isContributeur(u('utilisateur'))).toBe(false)
  })
})

describe('isModerateur', () => {
  it('retourne true pour moderateur', () => {
    expect(isModerateur(u('moderateur'))).toBe(true)
  })
  it('retourne false pour super-admin', () => {
    expect(isModerateur(u('super-admin'))).toBe(false)
  })
  it('retourne false pour null', () => {
    expect(isModerateur(null)).toBe(false)
  })
  it('retourne false pour contributeur', () => {
    expect(isModerateur(u('contributeur'))).toBe(false)
  })
  it('retourne false pour pretre', () => {
    expect(isModerateur(u('pretre'))).toBe(false)
  })
  it('retourne false pour utilisateur', () => {
    expect(isModerateur(u('utilisateur'))).toBe(false)
  })
})

describe('canPublish', () => {
  it('super-admin peut publier', () => {
    expect(canPublish(u('super-admin'))).toBe(true)
  })
  it('pretre peut publier', () => {
    expect(canPublish(u('pretre'))).toBe(true)
  })
  it('contributeur ne peut pas publier', () => {
    expect(canPublish(u('contributeur'))).toBe(false)
  })
  it('moderateur ne peut pas publier', () => {
    expect(canPublish(u('moderateur'))).toBe(false)
  })
  it('utilisateur ne peut pas publier', () => {
    expect(canPublish(u('utilisateur'))).toBe(false)
  })
  it('null ne peut pas publier', () => {
    expect(canPublish(null)).toBe(false)
  })
})

describe('canDraft', () => {
  it('super-admin peut créer draft', () => {
    expect(canDraft(u('super-admin'))).toBe(true)
  })
  it('pretre peut créer draft', () => {
    expect(canDraft(u('pretre'))).toBe(true)
  })
  it('contributeur peut créer draft', () => {
    expect(canDraft(u('contributeur'))).toBe(true)
  })
  it('moderateur ne peut pas créer draft', () => {
    expect(canDraft(u('moderateur'))).toBe(false)
  })
  it('utilisateur ne peut pas créer draft', () => {
    expect(canDraft(u('utilisateur'))).toBe(false)
  })
  it('null ne peut pas créer draft', () => {
    expect(canDraft(null)).toBe(false)
  })
})

describe('canModerate', () => {
  it('super-admin peut modérer', () => {
    expect(canModerate(u('super-admin'))).toBe(true)
  })
  it('pretre peut modérer', () => {
    expect(canModerate(u('pretre'))).toBe(true)
  })
  it('moderateur peut modérer', () => {
    expect(canModerate(u('moderateur'))).toBe(true)
  })
  it('contributeur ne peut pas modérer', () => {
    expect(canModerate(u('contributeur'))).toBe(false)
  })
  it('utilisateur ne peut pas modérer', () => {
    expect(canModerate(u('utilisateur'))).toBe(false)
  })
  it('null ne peut pas modérer', () => {
    expect(canModerate(null)).toBe(false)
  })
})

describe('isVerifie', () => {
  it('utilisateur-verifie est vérifié', () => {
    expect(isVerifie(u('utilisateur-verifie'))).toBe(true)
  })
  it('super-admin est vérifié (canPublish)', () => {
    expect(isVerifie(u('super-admin'))).toBe(true)
  })
  it('pretre est vérifié (canPublish)', () => {
    expect(isVerifie(u('pretre'))).toBe(true)
  })
  it("utilisateur simple n'est pas vérifié", () => {
    expect(isVerifie(u('utilisateur'))).toBe(false)
  })
  it("contributeur n'est pas vérifié par isVerifie seul", () => {
    expect(isVerifie(u('contributeur'))).toBe(false)
  })
  it("null n'est pas vérifié", () => {
    expect(isVerifie(null)).toBe(false)
  })
})

describe('isStaff', () => {
  it('super-admin est staff', () => {
    expect(isStaff(u('super-admin'))).toBe(true)
  })
  it('pretre est staff', () => {
    expect(isStaff(u('pretre'))).toBe(true)
  })
  it('contributeur est staff', () => {
    expect(isStaff(u('contributeur'))).toBe(true)
  })
  it('moderateur est staff', () => {
    expect(isStaff(u('moderateur'))).toBe(true)
  })
  it("utilisateur n'est pas staff", () => {
    expect(isStaff(u('utilisateur'))).toBe(false)
  })
  it("null n'est pas staff", () => {
    expect(isStaff(null)).toBe(false)
  })
})

describe('paroissesContribSlugs', () => {
  it('retourne [] si paroissesContrib absent', () => {
    expect(paroissesContribSlugs(u('contributeur'))).toEqual([])
  })

  it('retourne les slugs des objets paroisse', () => {
    const user = u('contributeur', [{ slug: 'bethleem', id: 1, nom: 'Bethléem' }])
    expect(paroissesContribSlugs(user)).toEqual(['bethleem'])
  })

  it('ignore les ids numériques (non-résolus)', () => {
    const user = u('contributeur', [1, 2])
    expect(paroissesContribSlugs(user)).toEqual([])
  })

  it('retourne [] pour null', () => {
    expect(paroissesContribSlugs(null)).toEqual([])
  })

  it('gère un tableau mixte (ids + objets)', () => {
    const user = u('contributeur', [1, { slug: 'bethleem', id: 1 }])
    expect(paroissesContribSlugs(user)).toEqual(['bethleem'])
  })
})

describe('canAccessParoisse', () => {
  it('super-admin peut accéder à toute paroisse', () => {
    expect(canAccessParoisse(u('super-admin'), 'bethleem')).toBe(true)
  })

  it('pretre peut accéder à toute paroisse', () => {
    expect(canAccessParoisse(u('pretre'), 'caissargues')).toBe(true)
  })

  it('contributeur peut accéder à sa paroisse', () => {
    const user = u('contributeur', [{ slug: 'bethleem', id: 1 }])
    expect(canAccessParoisse(user, 'bethleem')).toBe(true)
  })

  it('contributeur ne peut pas accéder à une autre paroisse', () => {
    const user = u('contributeur', [{ slug: 'bethleem', id: 1 }])
    expect(canAccessParoisse(user, 'caissargues')).toBe(false)
  })

  it('utilisateur ne peut pas accéder via canAccessParoisse', () => {
    expect(canAccessParoisse(u('utilisateur'), 'bethleem')).toBe(false)
  })

  it('null retourne false', () => {
    expect(canAccessParoisse(null, 'bethleem')).toBe(false)
  })
})

describe('accessControlMultiParoisse', () => {
  const ac = accessControlMultiParoisse()

  it('read retourne toujours true', () => {
    expect(ac.read({} as never)).toBe(true)
  })

  it('create autorise les staff qui peuvent drafter', () => {
    expect(ac.create({ req: { user: u('contributeur') } } as never)).toBe(true)
  })

  it('create refuse les utilisateurs sans droit', () => {
    expect(ac.create({ req: { user: u('utilisateur') } } as never)).toBe(false)
  })

  it('delete autorise les super-admin', () => {
    expect(ac.delete({ req: { user: u('super-admin') } } as never)).toBe(true)
  })

  it('delete refuse les contributeurs', () => {
    expect(ac.delete({ req: { user: u('contributeur') } } as never)).toBe(false)
  })

  it('update super-admin retourne true', () => {
    expect(ac.update({ req: { user: u('super-admin') } } as never)).toBe(true)
  })

  it('update contributeur sans paroisses retourne false', () => {
    expect(ac.update({ req: { user: u('contributeur', []) } } as never)).toBe(false)
  })

  it('update contributeur avec paroisse retourne un filtre where', () => {
    const user = u('contributeur', [{ slug: 'bethleem', id: 1 }])
    const result = ac.update({ req: { user } } as never)
    expect(result).toHaveProperty('paroisse.slug')
  })
})

describe('fieldSuperAdminOnly', () => {
  it('autorise super-admin', () => {
    expect(fieldSuperAdminOnly({ req: { user: u('super-admin') } } as never)).toBe(true)
  })

  it('refuse pretre', () => {
    expect(fieldSuperAdminOnly({ req: { user: u('pretre') } } as never)).toBe(false)
  })
})

describe('fieldSuperAdminOrModerateur', () => {
  it('autorise super-admin', () => {
    expect(fieldSuperAdminOrModerateur({ req: { user: u('super-admin') } } as never)).toBe(true)
  })

  it('autorise moderateur', () => {
    expect(fieldSuperAdminOrModerateur({ req: { user: u('moderateur') } } as never)).toBe(true)
  })

  it('refuse contributeur', () => {
    expect(fieldSuperAdminOrModerateur({ req: { user: u('contributeur') } } as never)).toBe(false)
  })
})
