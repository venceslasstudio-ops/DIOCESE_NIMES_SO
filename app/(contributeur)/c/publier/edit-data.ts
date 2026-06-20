// Chargement d'un document existant pour le mode édition du composer
// (/c/publier?type=<type>&edit=<id>). Lecture via `user` + `overrideAccess:
// false` : l'access control des collections décide ce qui est éditable
// (mode démo dev sans session : override, comme lib/contributeur/contenu-query).

import 'server-only'

import { getPayload } from 'payload'
import config from '@payload-config'

import type { Media, Utilisateur } from '@/payload-types'

import type { TypeContenu } from './config'
import type { FormValues } from './fields'

export interface EditPhoto {
  id: number
  url: string
  alt: string
}

/** Métadonnées de workflow du document édité (M8 : ne pas perdre la
 *  programmation en silence quand on rouvre un contenu programmé). */
export interface EditMeta {
  statut: string | null
  /** Valeur datetime-local si le document est programmé. */
  datePublicationProgrammee: string
}

export interface EditData {
  values: FormValues
  photo: EditPhoto | null
  meta: EditMeta | null
}

// ── Helpers ────────────────────────────────────────────────────
interface LexicalNodeLite {
  type?: string
  text?: string
  children?: LexicalNodeLite[]
}

/** Lexical minimal (paragraph/text/linebreak) → texte brut éditable. */
function lexicalToText(doc: unknown): string {
  const root = (doc as { root?: LexicalNodeLite } | null)?.root
  if (!root?.children) return ''
  return root.children
    .map((p) =>
      (p.children ?? []).map((n) => (n.type === 'linebreak' ? '\n' : (n.text ?? ''))).join(''),
    )
    .filter((p) => p.trim().length > 0)
    .join('\n\n')
}

/** ISO → valeur d'input locale (`YYYY-MM-DD[THH:mm]`), fuseau Europe/Paris. */
function isoToInput(iso: string | null | undefined, withTime: boolean): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const parts = new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Europe/Paris',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(d)
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ''
  const day = `${get('year')}-${get('month')}-${get('day')}`
  return withTime ? `${day}T${get('hour')}:${get('minute')}` : day
}

const relId = (v: unknown): string => {
  if (typeof v === 'number') return String(v)
  if (v && typeof v === 'object' && 'id' in v) return String((v as { id: number }).id)
  return ''
}

function toEditPhoto(v: number | Media | null | undefined): EditPhoto | null {
  if (!v || typeof v !== 'object') return null
  const url = v.sizes?.card?.url ?? v.url
  if (!url) return null
  return { id: v.id, url, alt: v.alt }
}

// ── Fetch principal ────────────────────────────────────────────
export async function fetchEditData(
  type: TypeContenu,
  id: number,
  user: Utilisateur | null,
): Promise<EditData | null> {
  const payload = await getPayload({ config })
  const common = {
    id,
    depth: 1,
    user: user ?? undefined,
    overrideAccess: user === null,
    disableErrors: true as const,
  }

  try {
    switch (type) {
      case 'annonce': {
        const d = await payload.findByID({ collection: 'annonces', ...common })
        if (!d) return null
        return {
          values: {
            titre: d.titre,
            contenu: lexicalToText(d.contenu),
            paroisse: relId(d.paroisse),
            categorie: d.categorie,
            dateExpiration: isoToInput(d.dateExpiration, true),
            lienExterne: d.lienExterne ?? '',
          },
          photo: toEditPhoto(d.photo),
          meta: {
            statut: d.statut,
            datePublicationProgrammee: isoToInput(d.datePublicationProgrammee, true),
          },
        }
      }
      case 'evenement': {
        const d = await payload.findByID({ collection: 'evenements', ...common })
        if (!d) return null
        return {
          values: {
            titre: d.titre,
            dateDebut: isoToInput(d.dateDebut, true),
            dateFin: isoToInput(d.dateFin, true),
            paroisses: d.paroisses.map(relId).filter(Boolean),
            categorie: d.categorie,
            lieu: d.lieu ?? '',
            description: lexicalToText(d.description),
          },
          photo: toEditPhoto(d.image),
          meta: {
            statut: d.statut ?? null,
            datePublicationProgrammee: isoToInput(d.datePublicationProgrammee, true),
          },
        }
      }
      case 'vie-paroisse': {
        const d = await payload.findByID({ collection: 'vie-paroisse', ...common })
        if (!d) return null
        return {
          values: {
            type: d.type,
            nomPrincipal: d.nomPrincipal,
            nomSecondaire: d.nomSecondaire ?? '',
            dateEvenement: isoToInput(d.dateEvenement, false),
            paroisse: relId(d.paroisse),
            description: lexicalToText(d.description),
            consentementPublication: d.consentementPublication ?? false,
            consentementPhoto: d.consentementPhoto ?? false,
          },
          photo: toEditPhoto(d.photo),
          meta: { statut: d.statut, datePublicationProgrammee: '' },
        }
      }
      case 'mission': {
        const d = await payload.findByID({ collection: 'missions', ...common })
        if (!d) return null
        return {
          values: {
            titre: d.titre,
            description: lexicalToText(d.description),
            paroisse: relId(d.paroisse),
            categoriemission: d.categoriemission,
            urgence: d.urgence,
            dateDebut: isoToInput(d.dateDebut, true),
            dateFin: isoToInput(d.dateFin, true),
            nbVolontairesMin: d.nbVolontairesMin != null ? String(d.nbVolontairesMin) : '',
            nbVolontairesMax: d.nbVolontairesMax != null ? String(d.nbVolontairesMax) : '',
          },
          photo: null,
          meta: null,
        }
      }
      case 'homelie': {
        const d = await payload.findByID({ collection: 'homelies', ...common })
        if (!d) return null
        return {
          values: {
            titre: d.titre,
            texte: lexicalToText(d.transcript),
            pretre: d.pretre,
            paroisse: relId(d.paroisse),
            date: isoToInput(d.date, false),
          },
          photo: null,
          meta: null,
        }
      }
      case 'groupe': {
        const d = await payload.findByID({ collection: 'groupes', ...common })
        if (!d) return null
        return {
          values: {
            nom: d.nom,
            categorieGroupe: d.categorieGroupe,
            paroisse: relId(d.paroisse),
            description: lexicalToText(d.description),
            responsableNom: d.responsable.nom,
            responsableEmail: d.responsable.email ?? '',
            responsableTelephone: d.responsable.telephone ?? '',
          },
          photo: null,
          meta: null,
        }
      }
      default:
        return null
    }
  } catch {
    return null
  }
}
