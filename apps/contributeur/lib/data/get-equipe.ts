import 'server-only'
import { unstable_cache } from 'next/cache'
import { createServerClient } from '@/lib/supabase/server'
import type { UtilisateurRow } from '@/lib/supabase/types'
import type { ParishSlug } from '@/lib/constants/parishes'
import { getParoisseIndex, type ParoisseLite } from './get-paroisses'

export type EquipeMember = {
  id: number
  nom: string
  slug: string | null
  role: string
  jobTitle: string | null
  bio: string | null
  photoUrl: string | null
  paroisseSlug: ParishSlug | null
  paroisseNom: string | null
  paroissesAffichage: { slug: ParishSlug; nom: string; couleur: string }[]
  categoriePastorale: string | null
  ordreAffichage: number
  publicProfile: boolean
  verifie: boolean
  archived: boolean
  suspendedUntil: string | null
  warningsCount: number
  email: string | null
}

function mapMember(
  row: UtilisateurRow,
  paroissesIdx: Map<number, ParoisseLite>,
  affichageByUser: Map<number, number[]>,
): EquipeMember {
  const par = row.paroisse_id ? paroissesIdx.get(row.paroisse_id) : null
  const affichageIds = affichageByUser.get(row.id) ?? []
  const paroissesAffichage = affichageIds
    .map((pid) => paroissesIdx.get(pid))
    .filter((p): p is ParoisseLite => Boolean(p))
    .map((p) => ({ slug: p.slug, nom: p.nom, couleur: p.couleur }))
  return {
    id: row.id,
    nom: row.nom ?? '—',
    slug: row.slug,
    role: row.role ?? 'utilisateur',
    jobTitle: row.job_title,
    bio: row.bio,
    photoUrl: row.photo_url,
    paroisseSlug: par?.slug ?? null,
    paroisseNom: par?.nom ?? null,
    paroissesAffichage,
    categoriePastorale: row.categorie_pastorale,
    ordreAffichage: row.ordre_affichage ?? 100,
    publicProfile: Boolean(row.public_profile),
    verifie: Boolean(row.verifie),
    archived: Boolean(row.archived),
    suspendedUntil: row.suspended_until,
    warningsCount: row.warnings_count ?? 0,
    email: row.email,
  }
}

export async function getEquipe(opts: {
  paroisseId?: number | null
  includeArchived?: boolean
}): Promise<EquipeMember[]> {
  return unstable_cache(
    async () => {
      const supabase = await createServerClient()
      let q = supabase
        .from('utilisateurs')
        .select(
          'id, supabase_uid, nom, slug, role, job_title, photo_url, bio, paroisse_id, categorie_pastorale, ordre_affichage, public_profile, verifie, archived, suspended_until, warnings_count, email, created_at, updated_at',
        )
        .in('role', ['pretre', 'contributeur', 'moderateur', 'super-admin'])
        .order('ordre_affichage', { ascending: true, nullsFirst: false })
        .order('nom', { ascending: true })
        .limit(200)
      if (!opts.includeArchived) q = q.eq('archived', false)
      if (opts.paroisseId) q = q.eq('paroisse_id', opts.paroisseId)
      const { data, error } = await q
      if (error) {
        // eslint-disable-next-line no-console
        console.error('[contrib/get-equipe] error', error.message)
        return []
      }
      const rows = (data ?? []) as UtilisateurRow[]
      if (rows.length === 0) return []
      const paroissesIdx = await getParoisseIndex()

      // M2M affichage paroisses (utilisateurs_rels path=paroissesAffichagePublic)
      const affichageByUser = new Map<number, number[]>()
      const { data: rels } = await supabase
        .from('utilisateurs_rels')
        .select('parent_id, paroisses_id, path')
        .in(
          'parent_id',
          rows.map((r) => r.id),
        )
        .eq('path', 'paroissesAffichagePublic')
      ;((rels ?? []) as { parent_id: number; paroisses_id: number | null }[]).forEach((r) => {
        if (r.paroisses_id == null) return
        const list = affichageByUser.get(r.parent_id) ?? []
        list.push(r.paroisses_id)
        affichageByUser.set(r.parent_id, list)
      })

      return rows.map((r) => mapMember(r, paroissesIdx, affichageByUser))
    },
    ['contrib-equipe', String(opts.paroisseId ?? 'all'), opts.includeArchived ? 'all' : 'active'],
    { revalidate: 60, tags: ['equipe', 'utilisateurs'] },
  )()
}

export async function getEquipeMemberById(id: number): Promise<EquipeMember | null> {
  return unstable_cache(
    async () => {
      const supabase = await createServerClient()
      const { data, error } = await supabase
        .from('utilisateurs')
        .select('*')
        .eq('id', id)
        .maybeSingle()
      if (error || !data) {
        if (error) console.error('[contrib/get-member-by-id] error', error.message)
        return null
      }
      const row = data as UtilisateurRow
      const paroissesIdx = await getParoisseIndex()
      const { data: rels } = await supabase
        .from('utilisateurs_rels')
        .select('parent_id, paroisses_id, path')
        .eq('parent_id', id)
        .eq('path', 'paroissesAffichagePublic')
      const affichageByUser = new Map<number, number[]>()
      const list: number[] = []
      ;((rels ?? []) as { paroisses_id: number | null }[]).forEach((r) => {
        if (r.paroisses_id != null) list.push(r.paroisses_id)
      })
      affichageByUser.set(id, list)
      return mapMember(row, paroissesIdx, affichageByUser)
    },
    ['contrib-equipe-member', String(id)],
    { revalidate: 30, tags: ['equipe', `user:${String(id)}`] },
  )()
}
