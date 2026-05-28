/* eslint-disable jsx-a11y/aria-role */
import Link from 'next/link'

import {
  Avatar,
  CFrame,
  CNavbar,
  CTopBar,
  ParishChip,
  RoleBadge,
  StatusBar,
  type ParishSlug,
} from '@/components/contributeur/primitives'
import { I } from '@/components/contributeur/icons'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Équipe' }

interface Member {
  n: string
  role: string
  mission: string
  on?: boolean
  warn?: string
}

const EAP: Member[] = [
  {
    n: 'Marie-Hélène Blanc',
    role: 'Coordinatrice EAP',
    mission: 'Liturgie · Sacrements',
    on: true,
  },
  { n: 'François Daléas', role: 'Économe', mission: 'Comptabilité · Bâti', on: true },
  { n: 'Anne Cardes', role: 'Catéchèse', mission: 'Caté primaire · 1ère com.', on: true },
  { n: 'Pierre Boyer', role: 'Communication', mission: 'Site · feuille paroissiale', on: true },
  {
    n: 'Hubert Vialle',
    role: 'Logistique',
    mission: 'Salles · matériel',
    warn: 'Mission à confirmer',
  },
]

const ALL_PARISHES: ParishSlug[] = ['bethleem', 'nde-short', 'caissargues', 'stpierre', 'stcesaire']

export default function EquipePage() {
  return (
    <CFrame>
      <StatusBar />
      <CTopBar
        role="pretre"
        back="/c"
        title="Équipe"
        subtitle="Bethléem · 14 membres"
        action={
          <button
            type="button"
            aria-label="Inviter"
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
          <span className="chip dark">Tous · 14</span>
          <span className="chip outline">Prêtres · 1</span>
          <span className="chip outline">EAP · 5</span>
          <span className="chip outline">Bénévoles · 8</span>
        </div>

        <div style={{ padding: '0 14px 8px' }}>
          <div
            style={{
              display: 'flex',
              gap: 8,
              alignItems: 'center',
              height: 40,
              padding: '0 14px',
              background: 'var(--c-surface)',
              border: '1px solid var(--c-border)',
              borderRadius: 12,
            }}
          >
            <I.search size={14} color="var(--c-text-muted)" />
            <input
              style={{
                flex: 1,
                background: 'transparent',
                border: 'none',
                outline: 'none',
                fontFamily: 'inherit',
                fontSize: 12.5,
              }}
              placeholder="Rechercher un membre…"
              aria-label="Rechercher un membre"
            />
          </div>
        </div>

        {/* Curé */}
        <div className="micro" style={{ color: 'var(--c-text-muted)', padding: '18px 16px 6px' }}>
          Curé
        </div>
        <div style={{ padding: '0 14px 8px' }}>
          <article className="surface" style={{ padding: 14, display: 'flex', gap: 12 }}>
            <Avatar name="Olivier Martin" size={52} color="var(--p-bethleem)" />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                }}
              >
                <span style={{ fontSize: 14, fontWeight: 600 }}>P. Olivier Martin</span>
                <RoleBadge role="pretre" compact />
              </div>
              <div style={{ fontSize: 11, color: 'var(--c-text-muted)', marginTop: 3 }}>
                Curé · ordonné 2009
              </div>
              <div style={{ display: 'flex', gap: 4, marginTop: 8 }}>
                {ALL_PARISHES.map((p) => (
                  <ParishChip key={p} slug={p} small />
                ))}
              </div>
            </div>
          </article>
        </div>

        {/* EAP */}
        <div className="micro" style={{ color: 'var(--c-text-muted)', padding: '18px 16px 6px' }}>
          Équipe d&apos;animation pastorale
        </div>
        <div style={{ padding: '0 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {EAP.map((m, i) => (
            <Link
              key={i}
              href={`/c/equipe/${i + 1}`}
              className="surface"
              style={{
                padding: 12,
                display: 'flex',
                gap: 11,
                textDecoration: 'none',
                color: 'inherit',
              }}
            >
              <Avatar name={m.n} size={38} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                  }}
                >
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{m.n}</span>
                  {m.on ? <I.eye size={13} color="var(--c-sage)" /> : null}
                </div>
                <div
                  style={{
                    fontSize: 11,
                    color: 'var(--c-primary)',
                    marginTop: 1,
                    fontWeight: 500,
                  }}
                >
                  {m.role}
                </div>
                <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)', marginTop: 2 }}>
                  {m.mission}
                </div>
                {m.warn ? (
                  <div
                    style={{
                      fontSize: 10,
                      color: 'var(--c-or-deep)',
                      marginTop: 5,
                      display: 'inline-flex',
                      gap: 4,
                      alignItems: 'center',
                    }}
                  >
                    <I.warning size={10} /> {m.warn}
                  </div>
                ) : null}
              </div>
              <I.chevronRight size={14} color="var(--c-text-mute2)" />
            </Link>
          ))}
        </div>

        {/* Inviter */}
        <div style={{ padding: '20px 14px 24px' }}>
          <Link
            href="/c/equipe/invitation"
            className="surface-cream"
            style={{
              padding: 14,
              display: 'flex',
              gap: 11,
              alignItems: 'center',
              textDecoration: 'none',
              color: 'inherit',
            }}
          >
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 999,
                background: 'var(--c-primary)',
                color: '#F4EFE7',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <I.qr size={17} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12.5, fontWeight: 600 }}>Inviter un nouveau membre</div>
              <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)', marginTop: 2 }}>
                QR code ou lien d&apos;invitation pré-rempli
              </div>
            </div>
            <I.chevronRight size={14} color="var(--c-text-muted)" />
          </Link>
        </div>
      </div>

      <CNavbar active="equipe" role="pretre" badge={{}} />
    </CFrame>
  )
}
