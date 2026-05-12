import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { OnboardingFlow } from '@/components/onboarding/onboarding-flow'
import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { getLegalTexts } from '@/lib/payload/getLegalTexts'
import { getAllParoisses } from '@/lib/payload/getParoisses'
import { needsOnboarding } from '@/lib/onboarding/needs-onboarding'
import { logger } from '@/lib/logger'

export const metadata: Metadata = {
  title: 'Bienvenue',
  robots: { index: false },
}

function computeInitialStep(missing: ('paroisse' | 'cgu' | 'confidentialite')[]): 1 | 2 | 3 | 4 {
  if (missing.includes('paroisse')) return 1
  if (missing.includes('cgu') || missing.includes('confidentialite')) return 4
  return 1
}

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const params = await searchParams

  const user = await getCurrentUser()
  if (!user) {
    const next = params.next ?? '/onboarding'
    redirect(`/connexion?next=${encodeURIComponent(next)}`)
  }

  const legalTexts = await getLegalTexts().catch(() => null)
  const onboardingResult = needsOnboarding(user, {
    cguVersion: legalTexts?.cguVersion ?? '1.0',
    confidentialiteVersion: legalTexts?.confidentialiteVersion ?? '1.0',
  })

  const rawNext = params.next ?? '/'
  const safeNext =
    rawNext.startsWith('/') && !rawNext.startsWith('//') && !rawNext.startsWith('/\\')
      ? rawNext
      : '/'

  if (!onboardingResult.needed) {
    redirect(safeNext)
  }

  const paroisses = await getAllParoisses().catch(() => [])
  const cguVersion = legalTexts?.cguVersion ?? '1.0'
  const confidentialiteVersion = legalTexts?.confidentialiteVersion ?? '1.0'

  const initialStep = computeInitialStep(onboardingResult.missingSteps)

  const paroisseList = paroisses.map((p) => ({
    id: typeof p.id === 'number' ? p.id : 0,
    slug: p.slug,
    nom: p.nom,
    couleur: p.couleur ?? null,
    adresse: p.adresse ?? null,
  }))

  logger.info({
    op: 'onboarding.started',
    userId: String(user.id),
    missingSteps: onboardingResult.missingSteps,
  })

  return (
    <div className="flex min-h-[calc(100svh-72px)] items-center justify-center px-4 py-8">
      <div className="w-full max-w-[420px]">
        <div
          className="rounded-2xl p-px"
          style={{
            background:
              'linear-gradient(135deg, var(--color-primary), var(--color-tertiary), var(--color-secondary))',
          }}
        >
          <div className="rounded-2xl bg-[var(--color-background)] px-6 py-8">
            <OnboardingFlow
              userId={String(user.id)}
              paroisses={paroisseList}
              initialStep={initialStep}
              next={safeNext}
              cguVersion={cguVersion}
              confidentialiteVersion={confidentialiteVersion}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
