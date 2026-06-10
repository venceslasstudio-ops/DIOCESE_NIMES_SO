import type { OfficeName, OfficeSection, OfficeSectionKind } from './types'
import { AelfPsaumeSchema } from './types'

/**
 * Normalisation des offices AELF (laudes, vêpres, complies) en sections
 * ordonnées prêtes pour le rendu. L'API renvoie un dictionnaire à clés
 * variables selon le jour : on parcourt un ordre canonique, on attache
 * chaque antienne au psaume/cantique qui la suit, on ignore les clés
 * vides ou inconnues (tolérance avant tout — cf. types.ts).
 */

interface SectionSpec {
  key: string
  label: string
  kind: OfficeSectionKind
  /** Clé de l'antienne associée (consommée, non rendue séparément) */
  antienneKey?: string
}

const COMMON_HEAD: SectionSpec[] = [
  { key: 'introduction', label: 'Introduction', kind: 'texte' },
  {
    key: 'psaume_invitatoire',
    label: 'Psaume invitatoire',
    kind: 'psaume',
    antienneKey: 'antienne_invitatoire',
  },
  { key: 'hymne', label: 'Hymne', kind: 'hymne' },
  { key: 'antienne_1', label: '', kind: 'texte' }, // consommée par psaume_1
  { key: 'psaume_1', label: 'Psaume', kind: 'psaume', antienneKey: 'antienne_1' },
  { key: 'antienne_2', label: '', kind: 'texte' },
  { key: 'psaume_2', label: 'Psaume', kind: 'psaume', antienneKey: 'antienne_2' },
  { key: 'antienne_3', label: '', kind: 'texte' },
  { key: 'psaume_3', label: 'Psaume', kind: 'psaume', antienneKey: 'antienne_3' },
  { key: 'pericope', label: 'Parole de Dieu', kind: 'lecture' },
  { key: 'repons', label: 'Répons', kind: 'texte' },
]

const BY_OFFICE: Record<OfficeName, SectionSpec[]> = {
  laudes: [
    ...COMMON_HEAD,
    {
      key: 'cantique_zacharie',
      label: 'Cantique de Zacharie',
      kind: 'psaume',
      antienneKey: 'antienne_zacharie',
    },
    { key: 'intercession', label: 'Intercession', kind: 'texte' },
    { key: 'notre_pere', label: 'Notre Père', kind: 'texte' },
    { key: 'oraison', label: 'Oraison', kind: 'oraison' },
    { key: 'benediction', label: 'Bénédiction', kind: 'oraison' },
  ],
  vepres: [
    ...COMMON_HEAD,
    {
      key: 'cantique_mariale',
      label: 'Magnificat',
      kind: 'psaume',
      antienneKey: 'antienne_magnificat',
    },
    { key: 'intercession', label: 'Intercession', kind: 'texte' },
    { key: 'notre_pere', label: 'Notre Père', kind: 'texte' },
    { key: 'oraison', label: 'Oraison', kind: 'oraison' },
    { key: 'benediction', label: 'Bénédiction', kind: 'oraison' },
  ],
  complies: [
    ...COMMON_HEAD,
    {
      key: 'cantique_symeon',
      label: 'Cantique de Syméon',
      kind: 'psaume',
      antienneKey: 'antienne_symeon',
    },
    { key: 'oraison', label: 'Oraison', kind: 'oraison' },
    { key: 'benediction', label: 'Bénédiction', kind: 'oraison' },
    { key: 'hymne_mariale', label: 'Hymne mariale', kind: 'hymne' },
  ],
}

export const OFFICE_LABELS: Record<OfficeName, string> = {
  laudes: 'Laudes',
  vepres: 'Vêpres',
  complies: 'Complies',
}

function asText(value: unknown): string | null {
  if (typeof value === 'string' && value.trim().length > 0) return value
  return null
}

/** Transforme le bloc office brut AELF en sections ordonnées pour le rendu. */
export function normalizeOffice(office: OfficeName, raw: Record<string, unknown>): OfficeSection[] {
  const specs = BY_OFFICE[office]
  const consumed = new Set<string>(specs.flatMap((s) => (s.antienneKey ? [s.antienneKey] : [])))
  const sections: OfficeSection[] = []

  for (const spec of specs) {
    // Les antiennes consommées par un psaume ne sont pas des sections
    if (consumed.has(spec.key)) continue
    const value = raw[spec.key]
    if (value === undefined || value === null) continue

    const antienne = spec.antienneKey ? asText(raw[spec.antienneKey]) : null

    // Psaume / cantique / hymne structuré : { reference?, titre?, texte }
    if (typeof value === 'object') {
      const parsed = AelfPsaumeSchema.safeParse(value)
      if (!parsed.success || parsed.data.texte.trim().length === 0) continue
      const ref = parsed.data.reference
      const label =
        parsed.data.titre ??
        (spec.kind === 'psaume' && ref && /^\d/.test(ref) ? `Psaume ${ref}` : spec.label)
      sections.push({
        id: spec.key,
        label,
        kind: spec.kind,
        reference: ref,
        antienne,
        html: parsed.data.texte,
      })
      continue
    }

    const html = asText(value)
    if (!html) continue
    sections.push({
      id: spec.key,
      label: spec.label,
      kind: spec.kind,
      reference: null,
      antienne,
      html,
    })
  }

  return sections
}
