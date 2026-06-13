import {
  Avatar,
  CFrame,
  CTopBar,
  ParishChip,
  StatusBar,
} from '@/components/contributeur/primitives'
import { I } from '@/components/contributeur/icons'
import { DemoBanner } from '@/components/contributeur/demo-banner'

import { requireContributorAccess } from '@/lib/contributeur/require-access'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Volontaires' }

const CONFIRMED = [
  { n: 'Marie Lecourt', phone: '06 12 ··· ··', when: 'Confirmée il y a 3 j', ord: 1 },
  { n: 'Pierre Boyer', phone: '06 78 ··· ··', when: 'Confirmée il y a 2 j', ord: 2 },
  { n: 'Sophie Carmès', phone: '07 41 ··· ··', when: 'Confirmée hier', ord: 3 },
  { n: 'Anonyme · invité', phone: 'Lien public', when: 'Inscrit ce matin', ord: 4 },
]

const PENDING = [
  { n: 'Jean-Marc Tardieu', phone: '06 24 ··· ··', when: 'Proposé hier' },
  { n: 'Christine V.', phone: '07 65 ··· ··', when: 'Proposée il y a 3 h' },
]

export default async function VolontairesPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ role?: string }>
}) {
  const { id } = await params
  const { role } = await searchParams
  const { uiRole } = await requireContributorAccess(role, {
    nextPath: `/c/missions/${id}/volontaires`,
  })
  return (
    <CFrame>
      <StatusBar />
      <CTopBar
        role={uiRole}
        back="/c/missions"
        title="Volontaires"
        subtitle="« Préparation Kermesse 2026 »"
      />

      <div className="c-scroll" style={{ paddingBottom: 110 }}>
        <DemoBanner />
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
              <ParishChip slug="nde-short" small />
            </div>
            <div style={{ fontSize: 14, fontWeight: 600 }}>Préparation salle Kermesse 2026</div>
            <div style={{ fontSize: 11, color: 'var(--c-text-muted)', marginTop: 4 }}>
              <I.clock size={10} style={{ display: 'inline' }} /> Ven. 7 juin · 14:00 — 18:00
            </div>
            <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                style={{
                  flex: 1,
                  height: 6,
                  background: 'var(--c-bg-2)',
                  borderRadius: 4,
                  overflow: 'hidden',
                }}
              >
                <div style={{ height: '100%', width: '33%', background: 'var(--c-warning)' }} />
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
        <div style={{ padding: '0 14px', display: 'flex', flexDirection: 'column', gap: 6 }}>
          {CONFIRMED.map((v, i) => (
            <article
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
                <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)', marginTop: 2 }}>
                  {v.phone} · {v.when}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  type="button"
                  aria-label="Appeler"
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
                  <I.phone size={13} />
                </button>
                <button
                  type="button"
                  aria-label="Envoyer un email"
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
                  <I.mail size={13} />
                </button>
              </div>
            </article>
          ))}
        </div>

        <div className="micro" style={{ color: 'var(--c-text-muted)', padding: '18px 16px 8px' }}>
          En attente
        </div>
        <div style={{ padding: '0 14px', display: 'flex', flexDirection: 'column', gap: 6 }}>
          {PENDING.map((v, i) => (
            <article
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
                <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)', marginTop: 2 }}>
                  {v.phone} · {v.when}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  type="button"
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
                  <I.check size={14} />
                </button>
                <button
                  type="button"
                  aria-label="Décliner"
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
                  <I.close size={14} />
                </button>
              </div>
            </article>
          ))}
        </div>

        <div style={{ padding: '20px 14px 24px' }}>
          <button type="button" className="btn btn-secondary btn-block">
            <I.download size={13} /> Exporter la liste (CSV)
          </button>
        </div>
      </div>
    </CFrame>
  )
}
