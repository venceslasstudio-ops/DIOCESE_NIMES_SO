import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { getLegalGlobal } from '@/lib/payload/getLegalGlobal'
import { accepterLegal } from '@/app/actions/accepter-legal'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Mise à jour des conditions',
  robots: { index: false },
}

export default async function LegalUpdatePage({
  searchParams,
}: {
  searchParams: Promise<{ docs?: string; next?: string }>
}) {
  const params = await searchParams

  const user = await getCurrentUser()
  if (!user) {
    redirect('/connexion')
  }

  const rawDocs = params.docs ?? ''
  const docs = rawDocs.split(',').filter((d) => d === 'cgu' || d === 'conf')
  if (docs.length === 0) {
    docs.push('cgu', 'conf')
  }

  const rawNext = params.next ?? '/'
  const safeNext =
    rawNext.startsWith('/') && !rawNext.startsWith('//') && !rawNext.startsWith('/\\')
      ? rawNext
      : '/'

  const cguDoc = (await getLegalGlobal('cgu').catch(() => null)) as Record<string, unknown> | null
  const confDoc = (await getLegalGlobal('confidentialite').catch(() => null)) as Record<
    string,
    unknown
  > | null

  const cguVersion = typeof cguDoc?.version === 'string' ? cguDoc.version : '1.0.0'
  const confVersion = typeof confDoc?.version === 'string' ? confDoc.version : '1.0.0'
  const cguNotes = typeof cguDoc?.notesDeVersion === 'string' ? cguDoc.notesDeVersion : ''
  const confNotes = typeof confDoc?.notesDeVersion === 'string' ? confDoc.notesDeVersion : ''

  return (
    <main className="flex min-h-[calc(100svh-72px)] items-center justify-center px-4 py-8">
      <div className="w-full max-w-[520px]">
        <div
          className="rounded-2xl p-px"
          style={{
            background:
              'linear-gradient(135deg, var(--color-primary), var(--color-tertiary), var(--color-secondary))',
          }}
        >
          <div className="rounded-2xl bg-[var(--color-background)] px-6 py-8">
            <div className="mb-6 rounded-xl bg-amber-50/50 p-4 text-sm text-amber-800">
              Nos conditions évoluent. Veuillez les revalider pour continuer.
            </div>

            <h1 className="font-display text-xl font-semibold text-[var(--color-text-primary)]">
              Mise à jour des conditions
            </h1>

            <form
              className="mt-6 space-y-5"
              action={async () => {
                'use server'
                const result = await accepterLegal({ docs, isReaccept: true })
                if (result.success) {
                  redirect(safeNext)
                }
              }}
            >
              {docs.includes('cgu') ? (
                <div className="space-y-2">
                  <label className="flex cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      name="cgu"
                      required
                      aria-required="true"
                      className="mt-0.5 h-5 w-5 shrink-0 rounded border-[var(--color-border)] accent-[var(--color-primary)]"
                    />
                    <span className="text-sm leading-relaxed text-[var(--color-text-primary)]/80">
                      J&apos;accepte les nouvelles{' '}
                      <a
                        href="/cgu"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[var(--color-primary)] underline-offset-2 hover:underline"
                      >
                        Conditions Générales d&apos;Utilisation
                      </a>{' '}
                      (version {cguVersion})
                    </span>
                  </label>
                  {cguNotes ? (
                    <p className="ml-8 text-xs text-[var(--color-text-primary)]/60">{cguNotes}</p>
                  ) : null}
                </div>
              ) : null}

              {docs.includes('conf') ? (
                <div className="space-y-2">
                  <label className="flex cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      name="conf"
                      required
                      aria-required="true"
                      className="mt-0.5 h-5 w-5 shrink-0 rounded border-[var(--color-border)] accent-[var(--color-primary)]"
                    />
                    <span className="text-sm leading-relaxed text-[var(--color-text-primary)]/80">
                      J&apos;accepte la nouvelle{' '}
                      <a
                        href="/politique-de-confidentialite"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[var(--color-primary)] underline-offset-2 hover:underline"
                      >
                        Politique de confidentialité
                      </a>{' '}
                      (version {confVersion})
                    </span>
                  </label>
                  {confNotes ? (
                    <p className="ml-8 text-xs text-[var(--color-text-primary)]/60">{confNotes}</p>
                  ) : null}
                </div>
              ) : null}

              <div className="flex flex-col gap-3 pt-2">
                <button
                  type="submit"
                  className="h-12 w-full rounded-xl bg-[var(--color-primary)] text-sm font-semibold text-[var(--color-background)] transition hover:bg-[var(--color-primary)]/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
                >
                  Accepter et continuer
                </button>
                <a
                  href="/parametres/compte#suppression"
                  className="text-center text-sm text-[var(--color-text-primary)]/60 underline-offset-2 hover:text-[var(--color-text-primary)] hover:underline"
                >
                  Refuser et supprimer mon compte
                </a>
              </div>
            </form>
          </div>
        </div>
      </div>
    </main>
  )
}
