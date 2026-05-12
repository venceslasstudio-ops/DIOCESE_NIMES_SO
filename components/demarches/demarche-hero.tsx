import type { Demarche, DemarcheIcone } from '../../lib/demarches/schema'

import { DemarcheIcon } from './demarche-icon'

interface DemarcheHeroProps {
  demarche: Pick<Demarche, 'titre' | 'sousTitre' | 'icone'>
}

const ICON_BG_MAP: Record<DemarcheIcone, string> = {
  water: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-200',
  bread: 'bg-amber-50 text-amber-700 dark:bg-amber-900/40 dark:text-amber-200',
  cross: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-200',
  rings: 'bg-rose-50 text-rose-700 dark:bg-rose-900/40 dark:text-rose-200',
  candle: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-200',
  door: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200',
  dove: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-200',
  flame: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-200',
}

export function DemarcheHero({ demarche }: DemarcheHeroProps) {
  return (
    <header className="pt-6 md:pt-10">
      <div
        className={[
          'flex h-12 w-12 items-center justify-center rounded-xl md:h-14 md:w-14',
          ICON_BG_MAP[demarche.icone],
        ].join(' ')}
      >
        <DemarcheIcon name={demarche.icone} className="h-7 w-7 md:h-8 md:w-8" />
      </div>
      <h1 className="font-display mt-4 text-[32px] leading-tight font-semibold text-[var(--color-text-primary)] md:text-[44px]">
        {demarche.titre}
      </h1>
      <p className="mt-2 max-w-2xl text-base text-[var(--color-text-primary)]/80 md:text-lg">
        {demarche.sousTitre}
      </p>
    </header>
  )
}
