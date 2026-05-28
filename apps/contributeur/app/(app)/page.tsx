import Link from 'next/link'
import { Eye, Flag, Flame, Mail, Megaphone, Calendar, HandHeart } from 'lucide-react'
import { Display } from '@/components/ui/display'
import { RoleBadge } from '@/components/ui/role-badge'
import { StatusChip } from '@/components/ui/status-chip'
import { TodoCard } from '@/components/ui/kpi-tile'
import { CSecH, ActivityRow } from '@/components/shell/c-section'
import { CFab } from '@/components/shell/c-fab'
import { CTopBar } from '@/components/shell/c-top-bar'
import { getCurrentUser } from '@/lib/auth/get-current-user'
import { getPretreDashboard } from '@/lib/data/get-dashboard-pretre'
import { getContribDashboard } from '@/lib/data/get-dashboard-contrib'
import { formatTimeCompactFr, formatDateFr } from '@/lib/utils/format-date'
import { PARISHES } from '@/lib/constants/parishes'
import type { ParishSlug } from '@/lib/constants/parishes'

export const dynamic = 'force-dynamic'

function categorieIcon(categorie: string | null) {
  switch (categorie) {
    case 'evenement':
      return <Calendar size={14} />
    case 'urgence':
      return <Flag size={14} />
    case 'besoin':
      return <HandHeart size={14} />
    default:
      return <Megaphone size={14} />
  }
}

function colorForParoisse(slug: ParishSlug | null): string {
  if (!slug) return 'var(--c-or)'
  return PARISHES[slug].couleur
}

function todayLabel(): string {
  const formatted = formatDateFr(new Date(), 'EEEE d MMMM')
  return formatted.charAt(0).toUpperCase() + formatted.slice(1)
}

export default async function HomeDashboardPage() {
  const user = await getCurrentUser()
  const isPretreOrSuper = user?.role === 'pretre' || user?.role === 'super'

  if (!isPretreOrSuper) {
    // Contributeur/modérateur : fallback léger sur dashboard contrib
    const contrib = await getContribDashboard({
      userId: user?.payloadId ?? null,
      paroisseIds: user?.paroisseIds,
    })
    const totalTodo = contrib.counts.brouillons + contrib.counts.enAttente
    return (
      <>
        <CTopBar badge={totalTodo} />
        <main className="contrib-scroll">
          <section style={{ padding: '0 16px 6px' }}>
            <Display size={26}>
              Bonjour <span className="display-italic">{user?.name ?? 'Contributeur'}</span>,
              <br />
              {todayLabel()}
            </Display>
            <p className="body-sm" style={{ marginTop: 8 }}>
              <strong style={{ color: 'var(--c-text)' }}>
                {contrib.counts.brouillons} brouillon{contrib.counts.brouillons === 1 ? '' : 's'}
              </strong>{' '}
              en cours d&apos;écriture.
            </p>
          </section>
          <CSecH title="Mes brouillons" action="Tout voir →" href="/contenu/annonces" />
          <div style={{ padding: '0 16px 30px' }}>
            <div className="surface" style={{ padding: '0 14px' }}>
              {contrib.myDrafts.length === 0 ? (
                <div
                  style={{
                    padding: 20,
                    textAlign: 'center',
                    fontSize: 12,
                    color: 'var(--c-text-muted)',
                  }}
                >
                  Aucun brouillon pour l&apos;instant.
                </div>
              ) : (
                contrib.myDrafts
                  .slice(0, 5)
                  .map((a) => (
                    <ActivityRow
                      key={a.id}
                      icon={categorieIcon(a.categorie)}
                      title={a.titre}
                      sub={a.paroisseNom}
                      status={<StatusChip status={a.statut} />}
                      time={formatTimeCompactFr(a.updatedAt)}
                      color={a.paroisseSlug ? colorForParoisse(a.paroisseSlug) : 'var(--c-primary)'}
                      href={`/contenu/annonces/${String(a.id)}`}
                    />
                  ))
              )}
            </div>
          </div>
        </main>
        <CFab label="Créer" />
      </>
    )
  }

  const data = await getPretreDashboard({ userId: user?.payloadId ?? null })
  const totalTodo =
    data.counts.draftsAvalider +
    data.counts.signalements +
    data.counts.intentions +
    data.counts.inscriptions
  return (
    <>
      <CTopBar badge={totalTodo} />
      <main className="contrib-scroll">
        <section style={{ padding: '0 16px 6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <RoleBadge role="pretre" />
            <span style={{ fontSize: 10.5, color: 'var(--c-text-muted)' }}>· 5 paroisses</span>
          </div>
          <Display size={26}>
            Bonjour <span className="display-italic">{user?.name ?? 'Père'}</span>,
            <br />
            {todayLabel()}
          </Display>
          <p className="body-sm" style={{ marginTop: 8 }}>
            <strong style={{ color: 'var(--c-text)' }}>
              {data.counts.draftsAvalider} brouillon{data.counts.draftsAvalider === 1 ? '' : 's'} à
              valider
            </strong>{' '}
            attendent votre regard.
          </p>
        </section>

        <CSecH title="À faire maintenant" />
        <div
          style={{
            padding: '0 16px',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 8,
          }}
        >
          <TodoCard
            icon={<Eye size={15} />}
            count={String(data.counts.draftsAvalider)}
            label="Brouillons à valider"
            urgent={data.counts.draftsAvalider > 0}
          />
          <TodoCard
            icon={<Flag size={15} />}
            count={String(data.counts.signalements)}
            label="Signalements"
            urgent={data.counts.signalements > 0}
          />
          <TodoCard
            icon={<Flame size={15} />}
            count={String(data.counts.intentions)}
            label="Intentions reçues"
          />
          <TodoCard
            icon={<Mail size={15} />}
            count={String(data.counts.inscriptions)}
            label="Inscriptions nouvelles"
          />
        </div>

        <CSecH title="Publier" />
        <div
          style={{
            padding: '0 16px',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr',
            gap: 8,
          }}
        >
          {[
            {
              icon: <Megaphone size={20} />,
              label: 'Annonce',
              bg: 'var(--c-sage-soft)',
              href: '/contenu/annonces/nouvelle',
            },
            {
              icon: <Flame size={20} />,
              label: 'Homélie',
              bg: 'var(--c-or-soft)',
              href: '/contenu/homelies',
            },
            {
              icon: <Calendar size={20} />,
              label: 'Événement',
              bg: '#F4DDA8',
              href: '/contenu/evenements/nouveau',
            },
          ].map((a) => (
            <Link
              key={a.label}
              href={a.href}
              style={{
                background: a.bg,
                border: 'none',
                borderRadius: 14,
                padding: '14px 10px',
                color: 'var(--c-primary)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: 6,
                textDecoration: 'none',
              }}
            >
              {a.icon}
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>{a.label}</span>
            </Link>
          ))}
        </div>

        <CSecH title="Mon activité" action="Tout voir →" href="/contenu" />
        <div style={{ padding: '0 16px' }}>
          <div className="surface" style={{ padding: '0 14px' }}>
            {data.myActivity.length === 0 ? (
              <div
                style={{
                  padding: 20,
                  textAlign: 'center',
                  fontSize: 12,
                  color: 'var(--c-text-muted)',
                }}
              >
                Aucune publication récente.
              </div>
            ) : (
              data.myActivity.map((a) => (
                <ActivityRow
                  key={a.id}
                  icon={categorieIcon(a.categorie)}
                  title={a.titre}
                  sub={a.paroisseNom}
                  status={<StatusChip status={a.statut} />}
                  time={formatTimeCompactFr(a.publishedAt ?? a.updatedAt)}
                  color={colorForParoisse(a.paroisseSlug)}
                  href={`/contenu/annonces/${String(a.id)}`}
                />
              ))
            )}
          </div>
        </div>

        <CSecH title="Activité de mon équipe" action="Tout voir →" href="/equipe" />
        <div style={{ padding: '0 16px 30px' }}>
          <div className="surface" style={{ padding: '0 14px' }}>
            {data.teamActivity.length === 0 ? (
              <div
                style={{
                  padding: 20,
                  textAlign: 'center',
                  fontSize: 12,
                  color: 'var(--c-text-muted)',
                }}
              >
                Aucune activité d&apos;équipe pour le moment.
              </div>
            ) : (
              data.teamActivity.map((a) => (
                <ActivityRow
                  key={a.id}
                  icon={a.statut === 'pending' ? <Eye size={14} /> : categorieIcon(a.categorie)}
                  title={a.titre}
                  sub={`par ${a.auteurNom}`}
                  status={<StatusChip status={a.statut} />}
                  time={formatTimeCompactFr(a.updatedAt)}
                  color={colorForParoisse(a.paroisseSlug)}
                  href={`/contenu/annonces/${String(a.id)}`}
                />
              ))
            )}
          </div>
        </div>
      </main>
      <CFab label="Créer" />
    </>
  )
}
