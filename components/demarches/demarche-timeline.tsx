import type { Demarche } from '../../lib/demarches/schema'

interface DemarcheTimelineProps {
  parcours: Demarche['parcours']
}

export function DemarcheTimeline({ parcours }: DemarcheTimelineProps) {
  return (
    <div className="mx-auto max-w-[600px]">
      <h2 className="font-display text-xl font-semibold text-[var(--color-text-primary)] md:text-2xl">
        Le parcours pas à pas
      </h2>
      <ol className="relative mt-5 list-none border-l-2 border-[var(--color-primary)]/20 pl-0">
        {parcours.map((step, index) => {
          const number = index + 1
          return (
            <li key={number} className="mb-6 ml-5 last:mb-0">
              <span
                className="absolute -left-3.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[var(--color-primary)]/20 bg-[var(--color-background)] text-xs font-bold text-[var(--color-primary)]"
                aria-hidden="true"
              >
                {number}
              </span>
              <h3 className="text-base font-semibold text-[var(--color-text-primary)]">
                {step.etape}
              </h3>
              <p className="mt-1 text-sm text-[var(--color-text-primary)]/80">{step.description}</p>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
