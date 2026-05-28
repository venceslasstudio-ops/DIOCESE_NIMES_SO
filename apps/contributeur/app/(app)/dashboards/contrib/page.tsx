import { Calendar, ChevronRight, Megaphone } from 'lucide-react'
import { Display } from '@/components/ui/display'
import { RoleBadge } from '@/components/ui/role-badge'
import { ParishChip } from '@/components/ui/parish-chip'
import { StatusChip } from '@/components/ui/status-chip'
import { CSecH, ActivityRow } from '@/components/shell/c-section'
import { CFab } from '@/components/shell/c-fab'
import { CTopBar } from '@/components/shell/c-top-bar'
import { getCurrentUser } from '@/lib/auth/get-current-user'
import { getContribDashboard } from '@/lib/data/get-dashboard-contrib'
import { getAllParoisses } from '@/lib/data/get-paroisses'
import { formatTimeCompactFr } from '@/lib/utils/format-date'
import { PARISHES, type ParishSlug } from '@/lib/constants/parishes'

export const dynamic = 'force-dynamic'

function colorFor(slug: ParishSlug | null): string {
  return slug ? PARISHES[slug].couleur : 'var(--c-primary)'
}

export default async function DashboardContribPage() {
  const user = await getCurrentUser()
  const data = await getContribDashboard({
    userId: user?.payloadId ?? null,
    paroisseIds: user?.paroisseIds,
  })
  const paroisses = await getAllParoisses()
  const myParoisse = paroisses.find((p) => user?.paroisseIds.includes(p.id))
  const firstName = user?.name?.split(' ')[0] ?? 'Contributeur'

  return (
    <>
      <CTopBar
        badge={data.counts.brouillons + data.counts.enAttente}
        user={
          user ? { name: user.name, color: myParoisse?.couleur ?? 'var(--c-primary)' } : undefined
        }
      />
      <main className="contrib-scroll">
        <section style={{ padding: '0 16px 6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <RoleBadge role="contributeur" />
            {myParoisse && <ParishChip slug={myParoisse.slug} small short />}
          </div>
          <Display size={26}>
            Bonjour <span className="display-italic">{firstName}</span>,
          </Display>
          <p className="body-sm" style={{ marginTop: 8 }}>
            {myParoisse ? `Vous êtes bénévole à ${myParoisse.nom}. ` : ''}
            <strong style={{ color: 'var(--c-text)' }}>
              {data.counts.brouillons} brouillon{data.counts.brouillons === 1 ? '' : 's'}
            </strong>{' '}
            en cours,{' '}
            <strong style={{ color: 'var(--c-text)' }}>{data.counts.enAttente} en attente</strong>{' '}
            de validation.
          </p>
        </section>

        <CSecH
          title="Mes brouillons"
          action={data.myDrafts.length > 0 ? `${String(data.myDrafts.length)} →` : undefined}
          href="/contenu/annonces"
        />
        <div style={{ padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {data.myDrafts.length === 0 ? (
            <div
              className="surface"
              style={{
                padding: 20,
                textAlign: 'center',
                fontSize: 12,
                color: 'var(--c-text-muted)',
              }}
            >
              Aucun brouillon.{' '}
              <a
                href="/contenu/annonces/nouvelle"
                style={{ color: 'var(--c-primary)', fontWeight: 600 }}
              >
                Créer la première annonce →
              </a>
            </div>
          ) : (
            data.myDrafts.slice(0, 3).map((a) => (
              <div
                key={a.id}
                className="surface"
                style={{
                  padding: 12,
                  borderLeft:
                    a.statut === 'rejected'
                      ? '3px solid var(--c-warning)'
                      : '1px solid var(--c-border)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    marginBottom: 6,
                  }}
                >
                  <StatusChip status={a.statut} />
                  <span style={{ fontSize: 10, color: 'var(--c-text-muted)' }}>
                    {formatTimeCompactFr(a.updatedAt)}
                  </span>
                </div>
                <div style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.25 }}>{a.titre}</div>
                {a.extrait && (
                  <div style={{ fontSize: 11, color: 'var(--c-text-muted)', marginTop: 4 }}>
                    {a.extrait.slice(0, 90)}
                    {a.extrait.length > 90 ? '…' : ''}
                  </div>
                )}
                <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
                  <a
                    href={`/contenu/annonces/${String(a.id)}`}
                    className="btn btn-primary"
                    style={{
                      height: 32,
                      fontSize: 10.5,
                      padding: '0 14px',
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                    }}
                  >
                    {a.statut === 'rejected' ? 'Corriger' : 'Continuer'}
                  </a>
                </div>
              </div>
            ))
          )}
        </div>

        <CSecH title="Mes publications" action="Voir stats →" href="/contenu/annonces" />
        <div style={{ padding: '0 16px' }}>
          <div className="surface" style={{ padding: '0 14px' }}>
            {data.myPublished.length === 0 ? (
              <div
                style={{
                  padding: 20,
                  textAlign: 'center',
                  fontSize: 12,
                  color: 'var(--c-text-muted)',
                }}
              >
                Vos publications apparaîtront ici.
              </div>
            ) : (
              data.myPublished
                .slice(0, 5)
                .map((a) => (
                  <ActivityRow
                    key={a.id}
                    icon={
                      a.categorie === 'evenement' ? <Calendar size={14} /> : <Megaphone size={14} />
                    }
                    title={a.titre}
                    sub={a.paroisseNom}
                    status={<StatusChip status={a.statut} />}
                    time={formatTimeCompactFr(a.publishedAt ?? a.updatedAt)}
                    color={colorFor(a.paroisseSlug)}
                    href={`/contenu/annonces/${String(a.id)}`}
                  />
                ))
            )}
          </div>
        </div>

        <CSecH title="On a besoin de vous" />
        <div style={{ padding: '0 16px 24px' }}>
          <div className="surface-sage" style={{ padding: 14, display: 'flex', gap: 11 }}>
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
              <Calendar size={17} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 3 }}>
                Missions ouvertes dans votre paroisse
              </div>
              <div style={{ fontSize: 10.5, color: 'var(--c-secondary)' }}>
                Voir les besoins de bénévolat et participer.
              </div>
            </div>
            <a href="/missions" style={{ color: 'var(--c-primary)', display: 'flex' }}>
              <ChevronRight size={14} />
            </a>
          </div>
        </div>
      </main>
      <CFab label="Nouvelle annonce" href="/contenu/annonces/nouvelle" />
    </>
  )
}
