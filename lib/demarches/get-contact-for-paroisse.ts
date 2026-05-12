import type { Paroisse, Setting } from '../../payload-types'

import type { Demarche, DemarcheQuiContacter } from './schema'

export interface DemarcheContact {
  /** Téléphone à appeler, format E.164 souhaitable mais on tolère "06 08 93 81 07". */
  tel: string | null
  /** Adresse e-mail à contacter. */
  email: string | null
  /** Libellé affiché à l'utilisateur ("Téléphone paroisse Bethléem", "Veille obsèques", etc.). */
  label: string
  /** Indique si ce contact est marqué urgent (impact visuel : badge rouge). */
  isUrgent: boolean
}

export interface ResolveContactInput {
  demarche: Pick<Demarche, 'quiContacter' | 'urgence'>
  paroisse?: Pick<Paroisse, 'nom' | 'telephone' | 'email'> | null
  settings: Pick<Setting, 'urgencyPhone' | 'urgencyLabel'>
  /** Fallback si paroisse absente et qu'on ne veut pas montrer de tel vide. */
  fallbackPermanenceLabel?: string
}

const TEL_REGEX = /^[+\d][\d\s().-]{4,30}$/
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Nettoie une valeur potentielle en tel valide pour `tel:` (ou renvoie null). */
export function sanitizeTel(value: string | null | undefined): string | null {
  if (!value) return null
  const trimmed = value.trim()
  if (!TEL_REGEX.test(trimmed)) return null
  return trimmed
}

/** Nettoie une valeur potentielle en e-mail valide pour `mailto:` (ou renvoie null). */
export function sanitizeEmail(value: string | null | undefined): string | null {
  if (!value) return null
  const trimmed = value.trim()
  if (!EMAIL_REGEX.test(trimmed)) return null
  return trimmed
}

/**
 * Résout le bon contact (tel + mail + label) pour une démarche donnée,
 * en tenant compte d'une éventuelle paroisse pré-sélectionnée et des Settings.
 *
 * Règles :
 * - `urgence-obseques` → toujours `settings.urgencyPhone` (peu importe la paroisse).
 * - `pretre` / `eap` → coords paroisse si dispo, sinon fallback urgence + libellé permanence.
 * - `permanence` → coords paroisse si dispo, sinon urgence comme fallback.
 */
export function getContactForDemarche(input: ResolveContactInput): DemarcheContact {
  const { demarche, paroisse, settings, fallbackPermanenceLabel } = input
  const qui: DemarcheQuiContacter = demarche.quiContacter

  if (qui === 'urgence-obseques') {
    return {
      tel: sanitizeTel(settings.urgencyPhone),
      email: null,
      label: settings.urgencyLabel ?? 'Veille obsèques',
      isUrgent: true,
    }
  }

  const tel = sanitizeTel(paroisse?.telephone) ?? sanitizeTel(settings.urgencyPhone)
  const email = sanitizeEmail(paroisse?.email)

  const label = paroisse?.nom
    ? `Paroisse ${paroisse.nom}`
    : (fallbackPermanenceLabel ?? 'Permanence — Lun–Ven 9h-12h')

  return {
    tel,
    email,
    label,
    isUrgent: demarche.urgence === 'urgent',
  }
}

/** Applique les overrides `paroisseSpecifique` à une démarche pour un slug paroisse donné. */
export function getDemarcheForParoisse<T extends Demarche>(
  demarche: T,
  paroisseSlug: string | null | undefined,
): T {
  if (!paroisseSlug) return demarche
  const overrides = demarche.paroisseSpecifique?.[paroisseSlug]
  if (!overrides) return demarche
  return { ...demarche, ...overrides }
}
