import { Eye, Flag, Flame, Mail, Megaphone, Calendar, Cross, HandHeart } from 'lucide-react'
import { Display } from '@/components/ui/display'
import { RoleBadge } from '@/components/ui/role-badge'
import { StatusChip } from '@/components/ui/status-chip'
import { TodoCard } from '@/components/ui/kpi-tile'
import { CSecH, ActivityRow } from '@/components/shell/c-section'
import { CFab } from '@/components/shell/c-fab'
import { CTopBar } from '@/components/shell/c-top-bar'

export const dynamic = 'force-dynamic'

export default function DashboardPretrePage() {
  return (
    <>
      <CTopBar badge={4} />
      <main className="contrib-scroll">
        {/* Greeting */}
        <section style={{ padding: '0 16px 6px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginBottom: 6,
            }}
          >
            <RoleBadge role="pretre" />
            <span style={{ fontSize: 10.5, color: 'var(--c-text-muted)' }}>· 5 paroisses</span>
          </div>
          <Display size={26}>
            Bonjour <span className="display-italic">Père Olivier</span>,
            <br />
            jeudi 15 mai
          </Display>
          <p className="body-sm" style={{ marginTop: 8 }}>
            Aujourd&apos;hui — préparation week-end de Pentecôte.{' '}
            <strong style={{ color: 'var(--c-text)' }}>3 brouillons à valider</strong> attendent
            votre regard.
          </p>
        </section>

        {/* À faire */}
        <CSecH title="À faire maintenant" />
        <div
          style={{
            padding: '0 16px',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 8,
          }}
        >
          <TodoCard icon={<Eye size={15} />} count="3" label="Brouillons à valider" urgent />
          <TodoCard icon={<Flag size={15} />} count="2" label="Signalements" urgent />
          <TodoCard icon={<Flame size={15} />} count="14" label="Intentions reçues" />
          <TodoCard icon={<Mail size={15} />} count="7" label="Inscriptions nouvelles" />
        </div>

        {/* Quick actions */}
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
            { icon: <Megaphone size={20} />, label: 'Annonce', bg: 'var(--c-sage-soft)' },
            { icon: <Flame size={20} />, label: 'Homélie', bg: 'var(--c-or-soft)' },
            { icon: <Calendar size={20} />, label: 'Événement', bg: '#F4DDA8' },
          ].map((a) => (
            <button
              key={a.label}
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
                cursor: 'pointer',
              }}
            >
              {a.icon}
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>{a.label}</span>
            </button>
          ))}
        </div>

        {/* Mon activité */}
        <CSecH title="Mon activité" action="Tout voir →" href="/contenu" />
        <div style={{ padding: '0 16px' }}>
          <div className="surface" style={{ padding: '0 14px' }}>
            <ActivityRow
              icon={<Megaphone size={14} />}
              title="Pèlerinage de Lourdes — inscriptions"
              sub="Bethléem"
              status={<StatusChip status="published" />}
              time="3 h"
              color="var(--p-bethleem)"
            />
            <ActivityRow
              icon={<Flame size={14} />}
              title="Homélie du 5e dimanche de Pâques"
              sub="5 paroisses"
              status={<StatusChip status="scheduled" />}
              time="hier"
              color="var(--c-or)"
            />
            <ActivityRow
              icon={<Calendar size={14} />}
              title="Veillée de Pentecôte"
              sub="Bethléem · 18 mai"
              status={<StatusChip status="published" />}
              time="il y a 2 j"
              color="var(--p-bethleem)"
            />
            <ActivityRow
              icon={<Cross size={14} />}
              title="Obsèques de Mme Boyer"
              sub="St-Pierre · 17 mai"
              status={<StatusChip status="published" />}
              time="il y a 2 j"
              color="var(--p-stpierre)"
            />
          </div>
        </div>

        {/* Activité de l'équipe */}
        <CSecH title="Activité de mon équipe" action="Tout voir →" href="/equipe" />
        <div style={{ padding: '0 16px 30px' }}>
          <div className="surface" style={{ padding: '0 14px' }}>
            <ActivityRow
              icon={<Megaphone size={14} />}
              title="Kermesse paroissiale 2026"
              sub="par Sec. NDE"
              status={<StatusChip status="pending" />}
              time="2 h"
              color="var(--p-nde)"
            />
            <ActivityRow
              icon={<HandHeart size={14} />}
              title="Recrutement bénévoles caté"
              sub="par C. Roux"
              status={<StatusChip status="pending" />}
              time="5 h"
              color="var(--p-stcesaire)"
            />
            <ActivityRow
              icon={<Megaphone size={14} />}
              title="Reprise du chapelet médité"
              sub="par EAP"
              status={<StatusChip status="published" />}
              time="hier"
              color="var(--p-stcesaire)"
            />
          </div>
        </div>
      </main>
      <CFab label="Créer" />
    </>
  )
}
