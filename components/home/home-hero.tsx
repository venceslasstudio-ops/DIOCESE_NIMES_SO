import type { Paroisse, Utilisateur } from '../../payload-types'
import type { NextMassInfo } from '../../lib/horaires/types'
import { ParishSelector } from '../parish-selector/parish-selector'
import { NextMassCountdown } from './next-mass-countdown'

interface HomeHeroProps {
  paroisse: Paroisse
  user: Utilisateur | null
  initialNextMass: NextMassInfo | null
  isIOS?: boolean
}

function getPrenom(fullName: string | null | undefined): string | null {
  if (!fullName) return null
  const first = fullName.trim().split(/\s+/)[0]
  return first ?? null
}

export function HomeHero({ paroisse, user, initialNextMass, isIOS }: HomeHeroProps) {
  const prenom = user ? getPrenom(user.nom) : null

  return (
    <header
      className="relative mx-auto max-w-6xl px-4 pt-6 pb-4 md:pt-10 md:pb-6"
      style={
        { '--accent-paroisse': paroisse.couleur ?? 'var(--color-primary)' } as React.CSSProperties
      }
    >
      <div
        className="absolute inset-0 -z-[1] rounded-xl opacity-[0.08]"
        style={{
          background: 'radial-gradient(circle at 50% 0%, var(--accent-paroisse), transparent 70%)',
        }}
        aria-hidden="true"
      />

      <div className="flex flex-col items-start gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1
            className="font-display text-2xl leading-tight font-semibold tracking-tight md:text-[28px]"
            aria-live="polite"
          >
            Paroisse {paroisse.nom}
          </h1>
          {prenom ? (
            <p className="mt-1 text-sm text-[var(--color-text-primary)]/70">Bonjour, {prenom}</p>
          ) : null}
        </div>

        <ParishSelector mode="hero" />

        <NextMassCountdown initial={initialNextMass} isIOS={isIOS} />
      </div>
    </header>
  )
}
