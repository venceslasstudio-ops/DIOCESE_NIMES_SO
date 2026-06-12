import { redirect } from 'next/navigation'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { getEnv } from '@/lib/env'
import { getAllParoisses } from '@/lib/payload/getParoisses'
import type { Role } from '@/components/contributeur/primitives'

import { ChoiceScreen } from './choice-screen'
import { Composer } from './composer'
import { TYPE_META, TYPES_CONTENU, type ParoisseLite, type TypeContenu } from './config'
import { fetchEditData } from './edit-data'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Publier' }

const UI_ROLES: Role[] = ['pretre', 'contributeur', 'moderateur', 'super']

const toUiRole = (role: string): Role | null => {
  if (role === 'super-admin') return 'super'
  return UI_ROLES.includes(role as Role) ? (role as Role) : null
}

/**
 * Composer unifié « publier comme on poste » (refonte contributeur 2026-06).
 * Sans `type` : choix parmi les tuiles autorisées pour le rôle.
 * Avec `type` : formulaire un écran + aperçu + barre Brouillon/Publier.
 */
export default async function PublierPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; role?: string; edit?: string }>
}) {
  const params = await searchParams
  const user = await getCurrentUser()

  // Rôle réel si connecté ; fallback dev `?role=` sinon (même convention que /c).
  let role: Role
  let roleQS = ''
  if (user) {
    const mapped = toUiRole(user.role)
    if (!mapped) redirect('/c/connexion')
    role = mapped
  } else {
    const raw = params.role ?? 'pretre'
    if (!UI_ROLES.includes(raw as Role)) redirect('/c/publier?role=pretre')
    role = raw as Role
    roleQS = `?role=${raw}`
  }

  // Paroisses réelles : celles du contributeur, les 5 pour prêtre/super-admin.
  const all = await getAllParoisses()
  let docs = all
  if (user && role === 'contributeur') {
    const ids = (user.paroissesContrib ?? []).map((p) => (typeof p === 'object' ? p.id : p))
    const filtered = all.filter((p) => ids.includes(p.id))
    if (filtered.length > 0) docs = filtered
  }
  const paroisses: ParoisseLite[] = docs.map((p) => ({
    id: p.id,
    slug: p.slug,
    nom: p.nom,
    nomCourt: p.nomCourt ?? null,
  }))

  const type = params.type
  if (!type) {
    return <ChoiceScreen role={role} roleQS={roleQS} />
  }
  if (
    !TYPES_CONTENU.includes(type as TypeContenu) ||
    !TYPE_META[type as TypeContenu].roles.includes(role)
  ) {
    redirect(`/c/publier${roleQS}`)
  }

  // Mode édition : /c/publier?type=<type>&edit=<id> (href de /c/contenu).
  // Lecture scoped par l'access control (user + overrideAccess: false) ;
  // mode démo dev sans session : override, comme la bibliothèque de contenu.
  const editId = params.edit ? Number(params.edit) : null
  if (editId !== null) {
    if (!Number.isInteger(editId) || editId <= 0) redirect(`/c/publier${roleQS}`)
    if (!user && getEnv().NODE_ENV === 'production') redirect('/c/connexion')
    const editData = await fetchEditData(type as TypeContenu, editId, user)
    if (!editData) redirect(`/c/contenu${roleQS}`)
    return (
      <Composer
        type={type as TypeContenu}
        role={role}
        paroisses={paroisses}
        roleQS={roleQS}
        editId={editId}
        initialValues={editData.values}
        initialPhoto={editData.photo}
      />
    )
  }

  return <Composer type={type as TypeContenu} role={role} paroisses={paroisses} roleQS={roleQS} />
}
