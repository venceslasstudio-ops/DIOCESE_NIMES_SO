import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { migrateAppearancePrefs, APPEARANCE_DEFAULTS } from '@/lib/appearance/schema'
import { SettingsShell } from '@/components/parametres/settings-shell'
import { AppearanceProvider } from '@/components/appearance/appearance-provider'
import { getCurrentSeason } from '@/lib/liturgique/get-current-season'

import { ThemeSection } from './theme-section'
import { TextSizeSection } from './text-size-section'
import { DensitySection } from './density-section'
import { ReducedMotionSection } from './reduced-motion-section'
import { LiturgicalPaletteSection } from './liturgical-palette-section'
import { ResetButton } from './reset-button'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Apparence — Paramètres',
}

export default async function ApparencePage() {
  const user = await getCurrentUser()

  let initialPrefs = { ...APPEARANCE_DEFAULTS }
  if (user) {
    try {
      const { getPayload } = await import('payload')
      const payloadConfig = (await import('@payload-config')).default
      const payload = await getPayload({ config: payloadConfig })
      const { docs } = await payload.find({
        collection: 'utilisateurs',
        where: { id: { equals: user.id } },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      })
      if (docs[0]) {
        initialPrefs = migrateAppearancePrefs(docs[0].appearancePrefs)
      }
    } catch {
      // Dégradation sur les defaults
    }
  }

  // Story 3.3 livrée → getCurrentSeason() retourne une saison, sinon null
  const currentSeason = getCurrentSeason()
  const liturgicalAvailable = currentSeason !== null

  return (
    <SettingsShell title="Apparence" subtitle="Thème, taille du texte, densité, animations">
      <AppearanceProvider initialPrefs={initialPrefs}>
        <ThemeSection />
        <TextSizeSection />
        <DensitySection />
        <ReducedMotionSection />
        <LiturgicalPaletteSection liturgicalAvailable={liturgicalAvailable} />
        <div className="border-t border-[var(--color-border)]/20 pt-6">
          <ResetButton />
        </div>
      </AppearanceProvider>
    </SettingsShell>
  )
}
