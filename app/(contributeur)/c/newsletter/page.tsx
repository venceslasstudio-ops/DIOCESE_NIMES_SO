import { CFrame, CSecH, CTopBar, KpiTile, StatusBar } from '@/components/contributeur/primitives'
import { I } from '@/components/contributeur/icons'
import { DemoBanner } from '@/components/contributeur/demo-banner'
import { NewsletterBuilder, SendNewsletterButton } from './newsletter-controls'

import { requireContributorAccess } from '@/lib/contributeur/require-access'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Newsletter hebdo' }

const SECTIONS = [
  {
    t: 'Annonces de la semaine',
    c: '4 annonces',
    on: true,
  },
  {
    t: 'Événements à venir',
    c: '8 événements · 5 paroisses',
    on: true,
  },
  {
    t: 'Vie sacramentelle',
    c: '1 mariage · 2 baptêmes · 1 décès',
    on: true,
    sensitive: true,
  },
  {
    t: 'Missions de bénévolat',
    c: 'Sélection 3 missions urgentes',
    on: true,
  },
  {
    t: 'Lecture du jour AELF',
    c: 'Auto · samedi',
    on: true,
  },
  {
    t: 'Citation hebdo',
    c: "« Le don de l'Esprit », Saint Augustin",
    on: false,
  },
  {
    t: 'Campagne de dons',
    c: 'Carême solidaire · 8 924 €',
    on: false,
  },
]

export default async function NewsletterPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>
}) {
  const { role } = await searchParams
  const { uiRole } = await requireContributorAccess(role, { nextPath: '/c/newsletter' })
  return (
    <CFrame>
      <StatusBar />
      <CTopBar
        role={uiRole}
        back="/c"
        title="Newsletter hebdo"
        subtitle="Envoi vendredi · 1 248 abonnés"
        action={
          <SendNewsletterButton
            subscribers={1248}
            elements={14}
            schedule="vendredi 16 mai 2026 · 18:00"
          />
        }
      />

      <div className="c-scroll" style={{ paddingBottom: 110 }}>
        <DemoBanner />
        <div
          style={{
            padding: '0 14px 14px',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr',
            gap: 6,
          }}
        >
          <KpiTile label="Abonnés" value="1 248" sub="+24" />
          <KpiTile label="Ouverture" value="62%" sub="↑ 4 pts" accent="var(--c-sage)" />
          <KpiTile label="Clics" value="18%" accent="var(--c-or)" />
        </div>

        <div style={{ padding: '0 16px 8px' }}>
          <div className="micro" style={{ color: 'var(--c-text-muted)', marginBottom: 6 }}>
            Objet de l&apos;email
          </div>
          <input
            className="input"
            style={{
              fontFamily: 'var(--ff-display)',
              fontSize: 16,
              fontWeight: 500,
              borderRadius: 12,
            }}
            defaultValue="Pentecôte : pèlerinage, kermesse et 3 obsèques à venir"
            aria-label="Objet de l'email"
          />
        </div>

        <CSecH title="Contenu sélectionné" action="14 éléments" />

        <NewsletterBuilder sections={SECTIONS} />

        <CSecH title="Programmation" />
        <div style={{ padding: '0 14px 24px' }}>
          <div
            className="surface"
            style={{ padding: 14, display: 'flex', gap: 11, alignItems: 'center' }}
          >
            <I.calendar size={16} color="var(--c-primary)" />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12, fontWeight: 600 }}>Vendredi 16 mai 2026 · 18:00</div>
              <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)', marginTop: 2 }}>
                Avant les messes du week-end
              </div>
            </div>
            <span
              style={{
                fontSize: 11,
                color: 'var(--c-primary)',
                textDecoration: 'underline',
                cursor: 'pointer',
              }}
            >
              Changer
            </span>
          </div>
        </div>
      </div>
    </CFrame>
  )
}
