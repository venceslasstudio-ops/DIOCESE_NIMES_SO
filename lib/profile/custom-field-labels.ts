export interface CustomFieldMeta {
  label: string
  placeholder: string
}

export const CUSTOM_FIELD_LABELS: Record<string, CustomFieldMeta> = {
  telephone_paroisse: { label: 'Téléphone (paroisse)', placeholder: '04 66 ...' },
  instagram: { label: 'Instagram', placeholder: '@pseudo' },
  competences: { label: 'Compétences / charismes', placeholder: 'Musique liturgique, ...' },
  disponibilites: { label: 'Disponibilités', placeholder: 'Mardis soir, week-ends...' },
  fonction_eap: {
    label: "Fonction Équipe d'Animation Pastorale",
    placeholder: 'Responsable liturgie, ...',
  },
}

const CUSTOM_KEY_REGEX = /^[a-z][a-z0-9_]{1,39}$/
const MAX_CUSTOM_FIELDS = 8

export function validateCustomKey(key: string): { valid: boolean; error?: string } {
  if (!CUSTOM_KEY_REGEX.test(key)) {
    return { valid: false, error: 'Clé invalide (format: lettre_minuscule, 2–40 caractères)' }
  }
  return { valid: true }
}

export function validateCustomFields(fields: Record<string, string> | null): {
  valid: boolean
  error?: string
} {
  if (fields === null) return { valid: true }
  const keys = Object.keys(fields)
  if (keys.length > MAX_CUSTOM_FIELDS) {
    return { valid: false, error: `Maximum ${String(MAX_CUSTOM_FIELDS)} champs custom` }
  }
  for (const key of keys) {
    const keyCheck = validateCustomKey(key)
    if (!keyCheck.valid) return { valid: false, error: keyCheck.error }
    const value = fields[key]
    if (typeof value !== 'string') {
      return { valid: false, error: `Valeur pour "${key}" doit être une chaîne` }
    }
    if (value.length > 200) {
      return { valid: false, error: `Valeur pour "${key}" trop longue (max 200)` }
    }
  }
  return { valid: true }
}

export function formatCustomLabel(key: string): string {
  const meta = CUSTOM_FIELD_LABELS[key]
  if (meta) return meta.label
  // snake_case → Title Case
  return key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}
