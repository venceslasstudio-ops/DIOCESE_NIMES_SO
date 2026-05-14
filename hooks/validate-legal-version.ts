import type { GlobalBeforeChangeHook } from 'payload'
import { ValidationError } from 'payload'

import { parseSemver, compareSemver } from '../lib/legal/semver'

/**
 * beforeChange hook pour les globals légaux (CGU, Confidentialité, Mentions légales).
 * - Valide le format semver X.Y.Z.
 * - Interdit toute modification sans bump de version.
 * - Interdit la régression de version.
 */
export const validateLegalVersionBump = (_slug: string): GlobalBeforeChangeHook => {
  return ({ data, originalDoc }): Record<string, unknown> => {
    const d = data as Record<string, unknown>
    const version = d.version as string | undefined

    if (!version || typeof version !== 'string') {
      throw new ValidationError({
        errors: [{ path: 'version', message: 'La version est requise (format X.Y.Z).' }],
      })
    }

    try {
      parseSemver(version)
    } catch {
      throw new ValidationError({
        errors: [{ path: 'version', message: 'Format X.Y.Z requis pour la version.' }],
      })
    }

    // Pas de originalDoc => création initiale du global
    if (!originalDoc) {
      return d
    }

    const orig = originalDoc as Record<string, unknown>
    const oldVersion = orig.version as string | undefined

    if (!oldVersion) {
      return d
    }

    if (oldVersion === version) {
      throw new ValidationError({
        errors: [
          {
            path: 'version',
            message: 'Vous devez bumper la version (semver) avant publication.',
          },
        ],
      })
    }

    try {
      const oldSemver = parseSemver(oldVersion)
      const newSemver = parseSemver(version)
      if (compareSemver(newSemver, oldSemver) < 0) {
        throw new ValidationError({
          errors: [
            {
              path: 'version',
              message: `La version ne peut pas régresser (${version} < ${oldVersion}).`,
            },
          ],
        })
      }
    } catch (err) {
      if (err instanceof ValidationError) throw err
      throw new ValidationError({
        errors: [{ path: 'version', message: 'Format X.Y.Z requis pour la version.' }],
      })
    }

    return d
  }
}
