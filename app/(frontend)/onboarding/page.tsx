import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { OnboardingFlow } from '@/components/onboarding/onboarding-flow'
import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { getLegalTexts } from '@/lib/payload/getLegalTexts'
import { getAllParoisses } from '@/lib/payload/getParoisses'

export const metadata: Metadata = {
  title: 'Bienvenue',
  robots: { index: false },
}

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const params = await searchParams

  const user = await getCurrentUser()
  if (!user) redirect('/connexion')

  // Si l'onboarding est déjà complété, on redirige directement
  if (user.paroisse && user.acceptedCguVersion) {
    redirect(params.next ?? '/')
  }

  const paroisses = await getAllParoisses().catch(() => [])
  const legalTexts = await getLegalTexts().catch(() => null)

  const cguVersion = legalTexts?.cguVersion ?? '1.0'
  const confidentialiteVersion = legalTexts?.confidentialiteVersion ?? '1.0'

  // Sanitize next
  const rawNext = params.next ?? '/'
  const safeNext =
    rawNext.startsWith('/') && !rawNext.startsWith('//') && !rawNext.startsWith('/\\')
      ? rawNext
      : '/'

  const paroisseList = paroisses.map((p) => ({ slug: p.slug, nom: p.nom }))

  return (
    <div className="flex min-h-[calc(100svh-72px)] items-center justify-center px-4 py-8">
      <div className="w-full max-w-[400px]">
        <div
          className="rounded-2xl p-px"
          style={{
            background:
              'linear-gradient(135deg, var(--color-primary), var(--color-tertiary), var(--color-secondary))',
          }}
        >
          <div className="rounded-2xl bg-[var(--color-background)] px-6 py-8">
            <div className="mb-6 text-center">
              <div
                aria-hidden="true"
                className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-primary)]/20 text-2xl"
              >
                🕊️
              </div>
              <h1
                className="font-display text-2xl font-semibold text-[var(--color-text-primary)]"
                style={{ fontFamily: 'var(--font-display, serif)' }}
              >
                Bienvenue
              </h1>
              <p className="mt-1 text-sm text-[var(--color-text-primary)]/70">
                Quelques secondes pour personnaliser votre expérience.
              </p>
            </div>

            <OnboardingFlow
              paroisses={paroisseList}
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
