import { z } from 'zod'

export const appearancePrefsSchema = z.object({
  version: z.literal(1),
  theme: z.enum(['light', 'dark', 'auto']),
  textSize: z.union([z.literal(16), z.literal(18), z.literal(20), z.literal(22)]),
  density: z.enum(['comfortable', 'compact']),
  reducedMotion: z.enum(['auto', 'always', 'never']),
  liturgicalPaletteOpt: z.boolean(),
})

export type AppearancePrefs = z.infer<typeof appearancePrefsSchema>

export const patchAppearancePrefsSchema = z.object({
  theme: z.enum(['light', 'dark', 'auto']).optional(),
  textSize: z.union([z.literal(16), z.literal(18), z.literal(20), z.literal(22)]).optional(),
  density: z.enum(['comfortable', 'compact']).optional(),
  reducedMotion: z.enum(['auto', 'always', 'never']).optional(),
  liturgicalPaletteOpt: z.boolean().optional(),
})

export type PatchAppearancePrefsInput = z.infer<typeof patchAppearancePrefsSchema>

export const APPEARANCE_DEFAULTS: AppearancePrefs = {
  version: 1,
  theme: 'auto',
  textSize: 16,
  density: 'comfortable',
  reducedMotion: 'auto',
  liturgicalPaletteOpt: true,
}

/**
 * Retourne les prefs migrées depuis null ou données legacy.
 * Migration douce : null → defaults, champs manquants → valeur par défaut.
 */
export function migrateAppearancePrefs(raw: unknown): AppearancePrefs {
  if (!raw || typeof raw !== 'object') return { ...APPEARANCE_DEFAULTS }
  const r = raw as Record<string, unknown>
  return {
    version: 1,
    theme: (['light', 'dark', 'auto'] as const).includes(r.theme as AppearancePrefs['theme'])
      ? (r.theme as AppearancePrefs['theme'])
      : APPEARANCE_DEFAULTS.theme,
    textSize: ([16, 18, 20, 22] as const).includes(r.textSize as AppearancePrefs['textSize'])
      ? (r.textSize as AppearancePrefs['textSize'])
      : APPEARANCE_DEFAULTS.textSize,
    density: (['comfortable', 'compact'] as const).includes(r.density as AppearancePrefs['density'])
      ? (r.density as AppearancePrefs['density'])
      : APPEARANCE_DEFAULTS.density,
    reducedMotion: (['auto', 'always', 'never'] as const).includes(
      r.reducedMotion as AppearancePrefs['reducedMotion'],
    )
      ? (r.reducedMotion as AppearancePrefs['reducedMotion'])
      : APPEARANCE_DEFAULTS.reducedMotion,
    liturgicalPaletteOpt:
      typeof r.liturgicalPaletteOpt === 'boolean'
        ? r.liturgicalPaletteOpt
        : APPEARANCE_DEFAULTS.liturgicalPaletteOpt,
  }
}
