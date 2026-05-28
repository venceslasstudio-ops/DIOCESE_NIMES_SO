import Link from 'next/link'
import { ChevronRight, Eye, Plus, QrCode, Search } from 'lucide-react'
import { Avatar } from '@/components/ui/avatar'
import { ParishChip } from '@/components/ui/parish-chip'
import { RoleBadge } from '@/components/ui/role-badge'
import { CTopBar } from '@/components/shell/c-top-bar'
import { getEquipe } from '@/lib/data/get-equipe'
import { PARISHES, type ParishSlug } from '@/lib/constants/parishes'
import type { RoleId } from '@/lib/constants/roles'

export const dynamic = 'force-dynamic'

const ALL_PAROISSES: ParishSlug[] = ['bethleem', 'nde', 'caissargues', 'stpierre', 'stcesaire']

function mapDbRoleToUi(role: string): RoleId {
  if (role === 'super-admin') return 'super'
  if (role === 'pretre') return 'pretre'
  if (role === 'moderateur') return 'moderateur'
  return 'contributeur'
}

export default async function EquipeListPage() {
  const members = await getEquipe({})
  const pretres = members.filter((m) => m.role === 'pretre')
  const eap = members.filter((m) => m.role === 'contributeur' || m.role === 'moderateur')
  const others = members.filter((m) => m.role === 'super-admin')

  return (
    <>
      <CTopBar
        back
        title="Équipe"
        subtitle={`${String(members.length)} membre${members.length === 1 ? '' : 's'}`}
        action={
          <button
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
            <Plus size={16} />
          </button>
        }
      />

      <main className="contrib-scroll" style={{ paddingBottom: 110 }}>
        <div
          style={{
            padding: '4px 14px 10px',
            display: 'flex',
            gap: 6,
            overflowX: 'auto',
            scrollbarWidth: 'none',
          }}
        >
          <span className="chip dark">Tous · {members.length}</span>
          <span className="chip outline">Prêtres · {pretres.length}</span>
          <span className="chip outline">EAP · {eap.length}</span>
          {others.length > 0 && <span className="chip outline">Super-admin · {others.length}</span>}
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
            <Search size={14} color="var(--c-text-muted)" />
            <input
              style={{
                flex: 1,
                background: 'transparent',
                border: 'none',
                outline: 'none',
                fontFamily: 'inherit',
                fontSize: 12.5,
                color: 'var(--c-text)',
              }}
              placeholder="Rechercher un membre…"
            />
          </div>
        </div>

        {members.length === 0 && (
          <div
            className="surface"
            style={{
              margin: '0 14px',
              padding: 30,
              textAlign: 'center',
              fontSize: 13,
              color: 'var(--c-text-muted)',
            }}
          >
            Aucun membre dans l&apos;équipe.
            <br />
            <span
              style={{
                color: 'var(--c-primary)',
                fontWeight: 600,
                marginTop: 8,
                display: 'inline-block',
              }}
            >
              Inviter le premier collaborateur →
            </span>
          </div>
        )}

        {pretres.length > 0 && (
          <>
            <div
              className="micro"
              style={{ color: 'var(--c-text-muted)', padding: '18px 16px 6px' }}
            >
              {pretres.length === 1 ? 'Curé' : 'Prêtres'}
            </div>
            {pretres.map((m) => (
              <div key={m.id} style={{ padding: '0 14px 8px' }}>
                <Link
                  href={`/equipe/${String(m.id)}`}
                  style={{ textDecoration: 'none', color: 'inherit' }}
                >
                  <div className="surface" style={{ padding: 14, display: 'flex', gap: 12 }}>
                    <Avatar name={m.nom} size={52} color="var(--p-bethleem)" />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                        }}
                      >
                        <span style={{ fontSize: 14, fontWeight: 600 }}>{m.nom}</span>
                        <RoleBadge role="pretre" compact />
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--c-text-muted)', marginTop: 3 }}>
                        {m.jobTitle ?? 'Prêtre'}
                      </div>
                      <div style={{ display: 'flex', gap: 4, marginTop: 8, flexWrap: 'wrap' }}>
                        {(m.paroissesAffichage.length > 0
                          ? m.paroissesAffichage.map((p) => p.slug)
                          : ALL_PAROISSES
                        ).map((slug) => (
                          <ParishChip key={slug} slug={slug} small short />
                        ))}
                      </div>
                    </div>
                  </div>
                </Link>
              </div>
            ))}
          </>
        )}

        {eap.length > 0 && (
          <>
            <div
              className="micro"
              style={{ color: 'var(--c-text-muted)', padding: '18px 16px 6px' }}
            >
              Équipe d&apos;animation pastorale
            </div>
            <div
              style={{
                padding: '0 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              {eap.map((m) => (
                <Link
                  key={m.id}
                  href={`/equipe/${String(m.id)}`}
                  style={{ textDecoration: 'none', color: 'inherit' }}
                >
                  <div className="surface" style={{ padding: 12, display: 'flex', gap: 11 }}>
                    <Avatar
                      name={m.nom}
                      size={38}
                      color={m.paroisseSlug ? PARISHES[m.paroisseSlug].couleur : undefined}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                        }}
                      >
                        <span style={{ fontSize: 13, fontWeight: 600 }}>{m.nom}</span>
                        {m.publicProfile && <Eye size={13} color="var(--c-sage)" />}
                      </div>
                      <div
                        style={{
                          fontSize: 11,
                          color: 'var(--c-primary)',
                          marginTop: 1,
                          fontWeight: 500,
                        }}
                      >
                        {m.jobTitle ?? (m.role === 'moderateur' ? 'Modérateur' : 'Contributeur')}
                      </div>
                      <div
                        style={{
                          fontSize: 10.5,
                          color: 'var(--c-text-muted)',
                          marginTop: 2,
                        }}
                      >
                        <RoleBadge role={mapDbRoleToUi(m.role)} compact /> {m.paroisseNom ?? ''}
                      </div>
                    </div>
                    <ChevronRight size={14} color="var(--c-text-mute2)" />
                  </div>
                </Link>
              ))}
            </div>
          </>
        )}

        <div style={{ padding: '20px 14px 24px' }}>
          <div
            className="surface-cream"
            style={{
              padding: 14,
              display: 'flex',
              gap: 11,
              alignItems: 'center',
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
                flexShrink: 0,
              }}
            >
              <QrCode size={17} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12.5, fontWeight: 600 }}>Inviter un nouveau membre</div>
              <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)', marginTop: 2 }}>
                QR code ou lien d&apos;invitation pré-rempli
              </div>
            </div>
            <ChevronRight size={14} color="var(--c-text-muted)" />
          </div>
        </div>
      </main>
    </>
  )
}
