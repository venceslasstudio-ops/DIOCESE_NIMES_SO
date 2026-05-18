import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { migrateAppearancePrefs, APPEARANCE_DEFAULTS } from '@/lib/appearance/schema'
import { AppearanceProvider } from '@/components/appearance/appearance-provider'
import { getCurrentSeason } from '@/lib/liturgique/get-current-season'

import { ThemeSection } from './theme-section'
import { TextSizeSection } from './text-size-section'
import { DensitySection } from './density-section'
import { ReducedMotionSection } from './reduced-motion-section'
import { LiturgicalPaletteSection } from './liturgical-palette-section'
import { MotionTiltSection } from './motion-tilt-section'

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

  const currentSeason = getCurrentSeason()
  const liturgicalAvailable = currentSeason !== null

  return (
    <AppearanceProvider initialPrefs={initialPrefs}>
      <div style={{ padding: '0 16px 90px' }}>
        <h1 className="sr-only">Apparence</h1>
        {/* Thème */}
        <ThemeSection />

        {/* Taille du texte */}
        <TextSizeSection />

        {/* Densité */}
        <DensitySection />

        {/* Plus — Réduire mouvements + Couleur liturgique */}
        <section aria-labelledby="more-heading">
          <div style={{ padding: '20px 0 8px' }}>
            <span
              id="more-heading"
              style={{
                fontSize: 11,
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: 'var(--c-text-muted)',
              }}
            >
              Plus
            </span>
          </div>
          <div
            className="card"
            style={{ padding: 0, overflow: 'hidden', borderRadius: 'var(--r-3)' }}
          >
            <ReducedMotionSection />
            <MotionTiltSection />
            <LiturgicalPaletteSection liturgicalAvailable={liturgicalAvailable} />
          </div>
        </section>
      </div>
    </AppearanceProvider>
  )
}
