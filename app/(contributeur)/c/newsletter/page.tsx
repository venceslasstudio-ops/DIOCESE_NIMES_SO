import { CFrame, CSecH, CTopBar, KpiTile, StatusBar } from '@/components/contributeur/primitives'
import { I } from '@/components/contributeur/icons'
import { DemoBanner } from '@/components/contributeur/demo-banner'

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
          <button
            type="button"
            style={{
              height: 32,
              padding: '0 12px',
              borderRadius: 999,
              background: 'var(--c-primary)',
              color: '#F4EFE7',
              border: 'none',
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: 0.04,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              fontFamily: 'inherit',
            }}
          >
            <I.send size={13} /> Envoyer
          </button>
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

        {/* Le mot du curé */}
        <div style={{ padding: '0 14px 12px' }}>
          <div className="surface-sage" style={{ padding: 12 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 6,
              }}
            >
              <span
                style={{
                  fontSize: 10.5,
                  fontWeight: 600,
                  color: 'var(--c-primary)',
                  letterSpacing: 0.08,
                  textTransform: 'uppercase',
                }}
              >
                Mot du curé
              </span>
              <div className="toggle on" style={{ width: 30, height: 18 }}>
                <div className="knob" style={{ width: 14, height: 14, left: 14 }} />
              </div>
            </div>
            <div
              style={{
                fontFamily: 'var(--ff-display)',
                fontSize: 13,
                fontStyle: 'italic',
                color: 'var(--c-text)',
                lineHeight: 1.5,
              }}
            >
              « Chers paroissiens, la Pentecôte nous appelle à oser… »
            </div>
          </div>
        </div>

        {/* Toggle list of sections */}
        <div style={{ padding: '0 14px', display: 'flex', flexDirection: 'column', gap: 6 }}>
          {SECTIONS.map((s, i) => (
            <div
              key={i}
              style={{
                padding: '12px 14px',
                background: 'var(--c-surface)',
                border: '1px solid var(--c-border)',
                borderRadius: 12,
                display: 'flex',
                alignItems: 'center',
                gap: 11,
              }}
            >
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 12.5, fontWeight: 600 }}>{s.t}</div>
                <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)', marginTop: 2 }}>
                  {s.c}
                </div>
                {s.sensitive ? (
                  <div
                    style={{
                      fontSize: 10,
                      color: 'var(--c-or-deep)',
                      marginTop: 4,
                      display: 'inline-flex',
                      gap: 3,
                      alignItems: 'center',
                    }}
                  >
                    <I.lock size={10} /> Accord famille requis
                  </div>
                ) : null}
              </div>
              <div className={`toggle ${s.on ? 'on' : ''}`}>
                <div className="knob" />
              </div>
            </div>
          ))}
        </div>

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
