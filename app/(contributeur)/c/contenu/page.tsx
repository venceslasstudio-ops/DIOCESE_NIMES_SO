import { redirect } from 'next/navigation'

import { CFrame, CNavbar, CTopBar, type Role } from '@/components/contributeur/primitives'
import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { getEnv } from '@/lib/env'
import {
  isContenuType,
  isStatutFilter,
  type ContenuType,
  type StatutFilter,
} from '@/lib/contributeur/contenu-config'
import { CONTENU_MAX_PAGE, fetchContenu } from '@/lib/contributeur/contenu-query'

import { ContenuFiltres } from './filtres'
import { ContenuListe } from './liste'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Contenu' }

const STAFF_ROLES = ['super-admin', 'pretre', 'contributeur', 'moderateur']
const MODERATION_ROLES = ['super-admin', 'pretre', 'moderateur']
const DEMO_ROLES: Role[] = ['pretre', 'contributeur', 'moderateur', 'super']

function uiRole(role: string): Role {
  if (role === 'super-admin') return 'super'
  if (role === 'contributeur' || role === 'moderateur') return role
  return 'pretre'
}

interface SearchParams {
  type?: string
  statut?: string
  q?: string
  page?: string
  role?: string
}

export default async function ContenuPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const params = await searchParams

  // ── Auth : session réelle, sinon mode démo en dev uniquement ──
  const user = await getCurrentUser()
  const isProd = getEnv().NODE_ENV === 'production'
  if (!user && isProd) redirect('/c/connexion')
  if (user && !STAFF_ROLES.includes(user.role)) redirect('/c/connexion')

  const demoRole: Role | undefined =
    !user && DEMO_ROLES.includes((params.role ?? '') as Role) ? (params.role as Role) : undefined
  const role: Role = user ? uiRole(user.role) : (demoRole ?? 'pretre')
  const moderationVisible = user ? MODERATION_ROLES.includes(user.role) : role !== 'contributeur'

  // ── Filtres ──
  const type: ContenuType | 'tous' =
    params.type && isContenuType(params.type) ? params.type : 'tous'
  const statut: StatutFilter =
    params.statut && isStatutFilter(params.statut) ? params.statut : 'tous'
  const q = (params.q ?? '').trim().slice(0, 100)
  const parsedPage = Number.parseInt(params.page ?? '1', 10)
  const page = Number.isNaN(parsedPage) ? 1 : Math.min(Math.max(parsedPage, 1), CONTENU_MAX_PAGE)

  const { items, total, hasMore } = await fetchContenu({ user, type, statut, q, page })

  return (
    <CFrame>
      <CTopBar
        role={role}
        back="/c"
        title="Contenu"
        subtitle={`${String(total)} publication${total > 1 ? 's' : ''}`}
      />
      <div className="c-scroll">
        <ContenuFiltres type={type} statut={statut} q={q} demoRole={demoRole} />
        <ContenuListe
          items={items}
          total={total}
          hasMore={hasMore}
          type={type}
          statut={statut}
          q={q}
          page={page}
          moderationVisible={moderationVisible}
          demoRole={demoRole}
        />
      </div>
      <CNavbar active="contenu" role={role} />
    </CFrame>
  )
}
