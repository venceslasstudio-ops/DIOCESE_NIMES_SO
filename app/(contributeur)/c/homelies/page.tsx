/* eslint-disable jsx-a11y/aria-role */
import {
  CFrame,
  CNavbar,
  CTopBar,
  StatusBar,
  StatusChip,
} from '@/components/contributeur/primitives'
import { I } from '@/components/contributeur/icons'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Homélies & pensées' }

const PUBLISHED = [
  { t: "Demeurer dans l'amour", d: '6e dim. Pâques · 12 mai', views: 248, mins: 9, audio: true },
  {
    t: "L'amour qui dépasse les frontières",
    d: '5e dim. Pâques · 5 mai',
    views: 312,
    mins: 11,
    audio: true,
  },
  {
    t: 'Pensée du jour · « Prier comme on respire »',
    d: 'Pensée · 3 mai',
    views: 184,
    mins: 0,
    audio: false,
  },
  {
    t: 'Le berger qui connaît ses brebis',
    d: '4e dim. Pâques · 28 avr.',
    views: 287,
    mins: 10,
    audio: true,
  },
]

export default function HomeliesPage() {
  return (
    <CFrame>
      <StatusBar />
      <CTopBar
        role="pretre"
        back="/c"
        title="Homélies & pensées"
        subtitle="12 publiées · 1 programmée"
        action={
          <button
            type="button"
            aria-label="Nouvelle homélie"
            style={{
              width: 36,
              height: 36,
              borderRadius: 12,
              background: 'var(--c-primary)',
              color: '#F4EFE7',
              border: 'none',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <I.plus size={16} />
          </button>
        }
      />

      <div className="c-scroll" style={{ paddingBottom: 110 }}>
        <div
          style={{
            padding: '4px 14px 10px',
            display: 'flex',
            gap: 6,
            overflowX: 'auto',
            scrollbarWidth: 'none',
          }}
        >
          <span className="chip dark">Homélies · 12</span>
          <span className="chip outline">Pensées · 5</span>
          <span className="chip outline">Programmées · 1</span>
        </div>

        <div className="micro" style={{ color: 'var(--c-text-muted)', padding: '8px 16px 6px' }}>
          À venir
        </div>
        <div style={{ padding: '0 14px 14px' }}>
          <article className="surface" style={{ padding: 14, borderLeft: '3px solid var(--c-or)' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                marginBottom: 8,
              }}
            >
              <StatusChip status="scheduled" />
              <span style={{ fontSize: 10.5, color: 'var(--c-text-muted)' }}>
                Dim. 18 mai · 07:00
              </span>
            </div>
            <div
              style={{
                fontFamily: 'var(--ff-display)',
                fontSize: 16,
                fontWeight: 500,
                marginBottom: 4,
              }}
            >
              Pentecôte — l&apos;Esprit qui ose
            </div>
            <div style={{ fontSize: 11, color: 'var(--c-text-muted)', marginBottom: 8 }}>
              Solennité de la Pentecôte · 5 paroisses · 8 min audio
            </div>
            <div
              style={{
                display: 'flex',
                gap: 8,
                alignItems: 'center',
                padding: 10,
                background: 'var(--c-bg-2)',
                borderRadius: 10,
                marginBottom: 10,
              }}
            >
              <button
                type="button"
                aria-label="Écouter"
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
                <I.play size={13} />
              </button>
              <div
                style={{
                  flex: 1,
                  height: 3,
                  background: 'var(--c-border)',
                  borderRadius: 4,
                  position: 'relative',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    height: '100%',
                    width: '0%',
                    background: 'var(--c-primary)',
                  }}
                />
              </div>
              <span
                style={{
                  fontSize: 10,
                  fontFamily: 'var(--ff-mono)',
                  color: 'var(--c-text-muted)',
                }}
              >
                00:00 / 08:14
              </span>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ height: 32, fontSize: 10.5, padding: '0 12px', flex: 1 }}
              >
                Modifier
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ height: 32, fontSize: 10.5, padding: '0 12px', flex: 1 }}
              >
                Reprogrammer
              </button>
            </div>
          </article>
        </div>

        <div className="micro" style={{ color: 'var(--c-text-muted)', padding: '8px 16px 6px' }}>
          Publiées récemment
        </div>
        <div style={{ padding: '0 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {PUBLISHED.map((h, i) => (
            <article key={i} className="surface" style={{ padding: 12 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  marginBottom: 4,
                }}
              >
                <span
                  style={{
                    fontFamily: 'var(--ff-display)',
                    fontSize: 14,
                    fontWeight: 500,
                    lineHeight: 1.25,
                  }}
                >
                  {h.t}
                </span>
                {h.audio ? (
                  <I.headphones size={13} color="var(--c-or)" />
                ) : (
                  <I.text size={13} color="var(--c-primary)" />
                )}
              </div>
              <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)' }}>{h.d}</div>
              <div
                style={{
                  display: 'flex',
                  gap: 10,
                  marginTop: 6,
                  fontSize: 10,
                  color: 'var(--c-text-muted)',
                }}
              >
                <span style={{ display: 'inline-flex', gap: 3, alignItems: 'center' }}>
                  <I.eye size={10} />
                  {h.views}
                </span>
                {h.audio ? (
                  <span style={{ display: 'inline-flex', gap: 3, alignItems: 'center' }}>
                    <I.clock size={10} />
                    {h.mins} min
                  </span>
                ) : null}
              </div>
            </article>
          ))}
        </div>

        <div style={{ height: 24 }} />
      </div>

      <CNavbar active="contenu" role="pretre" badge={{ contenu: 3 }} />
    </CFrame>
  )
}
