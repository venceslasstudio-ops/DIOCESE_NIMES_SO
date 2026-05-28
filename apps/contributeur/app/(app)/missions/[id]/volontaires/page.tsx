import { Check, Clock, Download, Mail, Phone, X } from 'lucide-react'
import { Avatar } from '@/components/ui/avatar'
import { ParishChip } from '@/components/ui/parish-chip'
import { CTopBar } from '@/components/shell/c-top-bar'

export const dynamic = 'force-dynamic'

const CONFIRMED = [
  {
    n: 'Marie Lecourt',
    phone: '06 12 ··· ··',
    when: 'Confirmée il y a 3 j',
    ord: 1,
  },
  { n: 'Pierre Boyer', phone: '06 78 ··· ··', when: 'Confirmée il y a 2 j', ord: 2 },
  { n: 'Sophie Carmès', phone: '07 41 ··· ··', when: 'Confirmée hier', ord: 3 },
  {
    n: 'Anonyme · invité',
    phone: 'Lien public',
    when: 'Inscrit ce matin',
    ord: 4,
  },
]

const WAITING = [
  { n: 'Jean-Marc Tardieu', phone: '06 24 ··· ··', when: 'Proposé hier' },
  { n: 'Christine V.', phone: '07 65 ··· ··', when: 'Proposée il y a 3 h' },
]

export default function VolunteersPage() {
  return (
    <>
      <CTopBar back title="Volontaires" subtitle="« Préparation Kermesse 2026 »" />

      <main className="contrib-scroll" style={{ paddingBottom: 110 }}>
        <div style={{ padding: '0 16px 14px' }}>
          <div className="surface-cream" style={{ padding: 14 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 6,
              }}
            >
              <span style={{ fontSize: 11, color: 'var(--c-text-muted)' }}>Mission</span>
              <ParishChip slug="nde" small short />
            </div>
            <div style={{ fontSize: 14, fontWeight: 600 }}>Préparation salle Kermesse 2026</div>
            <div
              style={{
                fontSize: 11,
                color: 'var(--c-text-muted)',
                marginTop: 4,
                display: 'inline-flex',
                gap: 4,
                alignItems: 'center',
              }}
            >
              <Clock size={10} /> Ven. 7 juin · 14:00 — 18:00
            </div>
            <div
              style={{
                marginTop: 10,
                display: 'flex',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <div
                style={{
                  flex: 1,
                  height: 6,
                  background: 'var(--c-bg-2)',
                  borderRadius: 4,
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: '33%',
                    background: 'var(--c-warning)',
                  }}
                />
              </div>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  fontFamily: 'var(--ff-mono)',
                }}
              >
                4/12
              </span>
            </div>
          </div>
        </div>

        <div
          style={{
            padding: '0 14px 10px',
            display: 'flex',
            gap: 6,
            overflowX: 'auto',
            scrollbarWidth: 'none',
          }}
        >
          <span className="chip dark">Confirmés · 4</span>
          <span className="chip outline">En attente · 2</span>
          <span className="chip outline">Tous · 6</span>
        </div>

        <div className="micro" style={{ color: 'var(--c-text-muted)', padding: '8px 16px' }}>
          Confirmés
        </div>
        <div
          style={{
            padding: '0 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}
        >
          {CONFIRMED.map((v, i) => (
            <div
              key={i}
              style={{
                padding: 12,
                background: 'var(--c-surface)',
                border: '1px solid var(--c-border)',
                borderRadius: 12,
                display: 'flex',
                gap: 11,
                alignItems: 'center',
              }}
            >
              <div
                style={{
                  width: 22,
                  fontSize: 13,
                  fontFamily: 'var(--ff-mono)',
                  color: 'var(--c-text-muted)',
                  textAlign: 'center',
                }}
              >
                {v.ord}
              </div>
              <Avatar name={v.n} size={36} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12.5, fontWeight: 600 }}>{v.n}</div>
                <div
                  style={{
                    fontSize: 10.5,
                    color: 'var(--c-text-muted)',
                    marginTop: 2,
                  }}
                >
                  {v.phone} · {v.when}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  aria-label="Téléphone"
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 999,
                    background: 'var(--c-sage-soft)',
                    border: 'none',
                    display: 'grid',
                    placeItems: 'center',
                    color: 'var(--c-primary)',
                  }}
                >
                  <Phone size={13} />
                </button>
                <button
                  aria-label="E-mail"
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 999,
                    background: 'var(--c-sage-soft)',
                    border: 'none',
                    display: 'grid',
                    placeItems: 'center',
                    color: 'var(--c-primary)',
                  }}
                >
                  <Mail size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="micro" style={{ color: 'var(--c-text-muted)', padding: '18px 16px 8px' }}>
          En attente
        </div>
        <div
          style={{
            padding: '0 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}
        >
          {WAITING.map((v, i) => (
            <div
              key={i}
              style={{
                padding: 12,
                background: 'var(--c-surface)',
                border: '1px dashed var(--c-tertiary-2)',
                borderRadius: 12,
                display: 'flex',
                gap: 11,
                alignItems: 'center',
              }}
            >
              <Avatar name={v.n} size={36} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12.5, fontWeight: 600 }}>{v.n}</div>
                <div
                  style={{
                    fontSize: 10.5,
                    color: 'var(--c-text-muted)',
                    marginTop: 2,
                  }}
                >
                  {v.phone} · {v.when}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  aria-label="Confirmer"
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 999,
                    background: 'var(--c-primary)',
                    color: '#F4EFE7',
                    border: 'none',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <Check size={14} />
                </button>
                <button
                  aria-label="Refuser"
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 999,
                    background: 'var(--c-surface)',
                    border: '1px solid var(--c-warning)',
                    color: 'var(--c-warning)',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div style={{ padding: '20px 14px 24px' }}>
          <button className="btn btn-secondary btn-block">
            <Download size={13} /> Exporter la liste (CSV)
          </button>
        </div>
      </main>
    </>
  )
}
