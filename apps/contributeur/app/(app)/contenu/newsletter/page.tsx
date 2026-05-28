import { Calendar, Lock, Send } from 'lucide-react'
import { KpiTile } from '@/components/ui/kpi-tile'
import { Toggle } from '@/components/ui/toggle'
import { CSecH } from '@/components/shell/c-section'
import { CTopBar } from '@/components/shell/c-top-bar'

export const dynamic = 'force-dynamic'

type Section = {
  t: string
  c: string
  on: boolean
  sensitive?: boolean
}

const SECTIONS: Section[] = [
  { t: 'Annonces de la semaine', c: '4 annonces', on: true },
  { t: 'Événements à venir', c: '8 événements · 5 paroisses', on: true },
  {
    t: 'Vie sacramentelle',
    c: '1 mariage · 2 baptêmes · 1 décès',
    on: true,
    sensitive: true,
  },
  { t: 'Missions de bénévolat', c: 'Sélection 3 missions urgentes', on: true },
  { t: 'Lecture du jour AELF', c: 'Auto · samedi', on: true },
  {
    t: 'Citation hebdo',
    c: "« Le don de l'Esprit » — Saint Augustin",
    on: false,
  },
  { t: 'Campagne de dons', c: 'Carême solidaire — 8 924 €', on: false },
]

export default function NewsletterPage() {
  return (
    <>
      <CTopBar
        back
        title="Newsletter hebdo"
        subtitle="Envoi vendredi · 1 248 abonnés"
        action={
          <button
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
            }}
          >
            <Send size={13} /> Envoyer
          </button>
        }
      />

      <main className="contrib-scroll" style={{ paddingBottom: 110 }}>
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
            defaultValue="Pentecôte — pèlerinage, kermesse et 3 obsèques à venir"
          />
        </div>

        <CSecH title="Contenu sélectionné" action="14 éléments" />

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
              <Toggle on small />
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

        <div
          style={{
            padding: '0 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}
        >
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
                <div
                  style={{
                    fontSize: 10.5,
                    color: 'var(--c-text-muted)',
                    marginTop: 2,
                  }}
                >
                  {s.c}
                </div>
                {s.sensitive && (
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
                    <Lock size={10} /> Accord famille requis
                  </div>
                )}
              </div>
              <Toggle on={s.on} />
            </div>
          ))}
        </div>

        <CSecH title="Programmation" />
        <div style={{ padding: '0 14px 24px' }}>
          <div
            className="surface"
            style={{ padding: 14, display: 'flex', gap: 11, alignItems: 'center' }}
          >
            <Calendar size={16} color="var(--c-primary)" />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12, fontWeight: 600 }}>Vendredi 16 mai 2026 — 18:00</div>
              <div
                style={{
                  fontSize: 10.5,
                  color: 'var(--c-text-muted)',
                  marginTop: 2,
                }}
              >
                Avant les messes du week-end
              </div>
            </div>
            <span
              style={{
                fontSize: 11,
                color: 'var(--c-primary)',
                textDecoration: 'underline',
              }}
            >
              Changer
            </span>
          </div>
        </div>
      </main>
    </>
  )
}
