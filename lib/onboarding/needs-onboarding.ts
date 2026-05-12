import type { Utilisateur } from '@/payload-types'
import type { LegalText } from '@/payload-types'

export type MissingStep = 'paroisse' | 'cgu' | 'confidentialite'

export interface NeedsOnboardingResult {
  needed: boolean
  missingSteps: MissingStep[]
}

export function needsOnboarding(
  user: Pick<Utilisateur, 'paroisse' | 'acceptedCguVersion' | 'acceptedConfidentialiteVersion'>,
  legal: Pick<LegalText, 'cguVersion' | 'confidentialiteVersion'>,
): NeedsOnboardingResult {
  const missingSteps: MissingStep[] = []

  if (user.paroisse === null || user.paroisse === undefined) {
    missingSteps.push('paroisse')
  }

  if (!user.acceptedCguVersion || user.acceptedCguVersion !== legal.cguVersion) {
    missingSteps.push('cgu')
  }

  if (
    !user.acceptedConfidentialiteVersion ||
    user.acceptedConfidentialiteVersion !== legal.confidentialiteVersion
  ) {
    missingSteps.push('confidentialite')
  }

  return {
    needed: missingSteps.length > 0,
    missingSteps,
  }
}
