import { BadgeCheck, Eye } from 'lucide-react'
import { Avatar } from '@/components/ui/avatar'
import { ParishChip } from '@/components/ui/parish-chip'
import { StickyBar } from '@/components/shell/c-section'
import { CTopBar } from '@/components/shell/c-top-bar'

export const dynamic = 'force-dynamic'

const FIELDS = [
  { l: 'Nom complet', v: 'Catherine Marie Dumont' },
  { l: 'Paroisse', v: 'Notre-Dame des Enfants' },
  { l: 'Sacrements reçus', v: 'Baptême · Confirmation · Mariage' },
  { l: 'Engagement paroissial', v: 'Catéchiste depuis 2019' },
  { l: 'Recommandée par', v: 'P. Marc Dubois (vérifié ✓)' },
]

export default function VerificationPage() {
  return (
    <>
      <CTopBar back title="Demande vérification" subtitle="2 sur 2 en attente" />

      <main className="contrib-scroll" style={{ paddingBottom: 130 }}>
        <div style={{ padding: '4px 16px 14px' }}>
          <div
            style={{
              background: 'var(--c-surface)',
              border: '1px solid var(--c-border)',
              borderRadius: 16,
              padding: 18,
              textAlign: 'center',
            }}
          >
            <Avatar name="Catherine Dumont" size={72} color="var(--p-nde)" />
            <div
              style={{
                fontFamily: 'var(--ff-display)',
                fontSize: 20,
                fontWeight: 500,
                marginTop: 12,
              }}
            >
              Catherine Dumont
            </div>
            <div
              style={{
                fontSize: 11,
                color: 'var(--c-text-muted)',
                marginTop: 4,
              }}
            >
              catherine.d@orange.fr · inscrite le 8 avril 2026
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                gap: 6,
                marginTop: 10,
              }}
            >
              <ParishChip slug="nde" small short />
              <span className="chip outline" style={{ fontSize: 9.5 }}>
                3 commentaires
              </span>
            </div>
          </div>

          <div style={{ marginTop: 16 }}>
            <div className="micro" style={{ color: 'var(--c-text-muted)', marginBottom: 8 }}>
              Informations déclarées
            </div>
            <div className="surface" style={{ padding: '0 14px' }}>
              {FIELDS.map((f, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    padding: '11px 0',
                    borderBottom: i < FIELDS.length - 1 ? '1px solid var(--c-border)' : 'none',
                    justifyContent: 'space-between',
                  }}
                >
                  <span style={{ fontSize: 11, color: 'var(--c-text-muted)' }}>{f.l}</span>
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 500,
                      textAlign: 'right',
                      maxWidth: 200,
                    }}
                  >
                    {f.v}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ marginTop: 16 }}>
            <div className="micro" style={{ color: 'var(--c-text-muted)', marginBottom: 8 }}>
              Pièce d&apos;identité paroissien
            </div>
            <div className="surface" style={{ padding: 12 }}>
              <div
                style={{
                  height: 130,
                  borderRadius: 10,
                  background: 'var(--c-bg-2)',
                  backgroundImage:
                    'repeating-linear-gradient(45deg, var(--c-bg-2), var(--c-bg-2) 10px, var(--c-surface-3) 10px, var(--c-surface-3) 20px)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative',
                  marginBottom: 10,
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    top: 8,
                    right: 8,
                    padding: '2px 7px',
                    borderRadius: 999,
                    background: 'rgba(255,255,255,0.9)',
                    fontSize: 9.5,
                    fontFamily: 'var(--ff-mono)',
                    color: 'var(--c-text-muted)',
                  }}
                >
                  JPG · 1.2 MB
                </div>
                <span
                  style={{
                    fontFamily: 'var(--ff-mono)',
                    fontSize: 10.5,
                    color: 'var(--c-text-muted)',
                    padding: '3px 8px',
                    background: 'rgba(255,255,255,0.85)',
                    borderRadius: 4,
                  }}
                >
                  CARTE PAROISSIEN — 2026
                </span>
              </div>
              <button className="btn btn-secondary" style={{ height: 34, fontSize: 11 }}>
                <Eye size={13} /> Agrandir
              </button>
            </div>
          </div>

          <div
            className="surface-sage"
            style={{
              padding: 12,
              display: 'flex',
              gap: 10,
              marginTop: 16,
            }}
          >
            <BadgeCheck size={15} color="var(--c-primary)" />
            <div>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  color: 'var(--c-primary)',
                  marginBottom: 3,
                }}
              >
                Vérifications automatiques · 3/3
              </div>
              <div
                style={{
                  fontSize: 10.5,
                  color: 'var(--c-secondary)',
                  lineHeight: 1.45,
                }}
              >
                Email actif · Domicile cohérent avec paroisse · Recommandant prêtre vérifié.
              </div>
            </div>
          </div>
        </div>
      </main>

      <StickyBar
        left={
          <button
            className="btn"
            style={{
              padding: '0 16px',
              background: 'transparent',
              color: 'var(--c-warning)',
              border: '1px solid var(--c-warning)',
            }}
          >
            Refuser
          </button>
        }
        right={
          <button className="btn btn-primary" style={{ flex: 1 }}>
            <BadgeCheck size={14} /> Vérifier le compte
          </button>
        }
      />
    </>
  )
}
