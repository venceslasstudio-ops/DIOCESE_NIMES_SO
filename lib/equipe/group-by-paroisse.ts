import type { TeamMember } from './get-all-team-members'

export type ParoisseSlug = string

export interface GroupedTeam {
  groups: Record<ParoisseSlug, TeamMember[]>
  transverse: TeamMember[]
  order: ParoisseSlug[]
}

/**
 * Groupe les membres de l'équipe par paroisse d'affichage public.
 * - Une personne avec plusieurs paroisses apparaît dans chaque groupe correspondant.
 * - Les personnes sans paroisse (et sans paroissesAffichagePublic) vont dans le bucket transverse.
 * - L'ordre des clés suit l'ordre fourni en paramètre.
 */
export function groupByParoisse(members: TeamMember[], paroisseOrder: ParoisseSlug[]): GroupedTeam {
  const groups: Record<ParoisseSlug, TeamMember[]> = {}
  const transverse: TeamMember[] = []
  const seenInTransverse = new Set<number>()

  for (const member of members) {
    const displayParoisses = member.paroissesAffichagePublic ?? []
    const hasParoisse = displayParoisses.length > 0 || member.paroisse

    if (!hasParoisse) {
      if (!seenInTransverse.has(member.id)) {
        transverse.push(member)
        seenInTransverse.add(member.id)
      }
      continue
    }

    const slugs = new Set<ParoisseSlug>()

    if (member.paroisse?.slug) {
      slugs.add(member.paroisse.slug)
    }

    for (const p of displayParoisses) {
      if (p.slug) slugs.add(p.slug)
    }

    if (slugs.size === 0) {
      if (!seenInTransverse.has(member.id)) {
        transverse.push(member)
        seenInTransverse.add(member.id)
      }
      continue
    }

    for (const slug of slugs) {
      groups[slug] ??= []
      // Éviter doublon dans le même groupe
      if (!groups[slug].some((m) => m.id === member.id)) {
        groups[slug].push(member)
      }
    }
  }

  // Trier chaque groupe par ordreAffichage puis nom
  for (const slug of Object.keys(groups)) {
    const group = groups[slug]
    if (!group) continue
    groups[slug] = group.sort((a, b) => {
      const ordreA = a.ordreAffichage ?? 999
      const ordreB = b.ordreAffichage ?? 999
      if (ordreA !== ordreB) return ordreA - ordreB
      return a.nom.localeCompare(b.nom, 'fr')
    })
  }

  // Ordonner les clés selon paroisseOrder, puis alphabétique pour les inconnues
  const known = paroisseOrder.filter((s) => groups[s] && groups[s].length > 0)
  const unknown = Object.keys(groups)
    .filter((s) => !paroisseOrder.includes(s) && groups[s] && groups[s].length > 0)
    .sort((a, b) => a.localeCompare(b, 'fr'))

  return {
    groups,
    transverse,
    order: [...known, ...unknown],
  }
}
