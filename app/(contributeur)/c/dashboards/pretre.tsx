/* eslint-disable jsx-a11y/aria-role -- "role" prop here is a domain role, not an ARIA role */
import {
  CFab,
  CFrame,
  CNavbar,
  CSecH,
  CTopBar,
  Display,
  RoleBadge,
  StatusBar,
} from '@/components/contributeur/primitives'
import { ActivityRow, TodoCard } from '@/components/contributeur/dashboard-bits'
import { I } from '@/components/contributeur/icons'

export function DashboardPretre() {
  return (
    <CFrame>
      <StatusBar />
      <CTopBar role="pretre" badge={4} />

      <div className="c-scroll">
        {/* Greeting */}
        <div style={{ padding: '0 16px 6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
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
        </div>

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
          <TodoCard icon={<I.eye size={15} />} count="3" label="Brouillons à valider" urgent />
          <TodoCard icon={<I.flag size={15} />} count="2" label="Signalements" urgent />
          <TodoCard icon={<I.candle size={15} />} count="14" label="Intentions reçues" />
          <TodoCard icon={<I.mail size={15} />} count="7" label="Inscriptions nouvelles" />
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
            { i: <I.mega size={20} />, t: 'Annonce', bg: 'var(--c-sage-soft)' },
            { i: <I.candle size={20} />, t: 'Homélie', bg: 'var(--c-or-soft)' },
            { i: <I.calendar size={20} />, t: 'Événement', bg: '#F4DDA8' },
          ].map((a) => (
            <button
              key={a.t}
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
                fontFamily: 'inherit',
                textAlign: 'left',
              }}
            >
              {a.i}
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>{a.t}</span>
            </button>
          ))}
        </div>

        {/* Mon activité récente */}
        <CSecH title="Mon activité" action="Tout voir →" />
        <div style={{ padding: '0 16px' }}>
          <div className="surface" style={{ padding: '0 14px' }}>
            <ActivityRow
              icon="mega"
              title="Pèlerinage de Lourdes — inscriptions"
              sub="Bethléem"
              status="published"
              time="3 h"
              color="var(--p-bethleem)"
            />
            <ActivityRow
              icon="candle"
              title="Homélie du 5e dimanche de Pâques"
              sub="5 paroisses"
              status="scheduled"
              time="hier"
              color="var(--c-or)"
            />
            <ActivityRow
              icon="calendar"
              title="Veillée de Pentecôte"
              sub="Bethléem · 18 mai"
              status="published"
              time="il y a 2 j"
              color="var(--p-bethleem)"
            />
            <ActivityRow
              icon="cross"
              title="Obsèques de Mme Boyer"
              sub="St-Pierre · 17 mai"
              status="published"
              time="il y a 2 j"
              color="var(--p-stpierre)"
              last
            />
          </div>
        </div>

        {/* Activité de l'équipe */}
        <CSecH title="Activité de mon équipe" action="Tout voir →" />
        <div style={{ padding: '0 16px 30px' }}>
          <div className="surface" style={{ padding: '0 14px' }}>
            <ActivityRow
              icon="mega"
              title="Kermesse paroissiale 2026"
              sub="par Sec. NDE"
              status="pending"
              time="2 h"
              color="var(--p-nde)"
            />
            <ActivityRow
              icon="handHeart"
              title="Recrutement bénévoles caté"
              sub="par C. Roux"
              status="pending"
              time="5 h"
              color="var(--p-stcesaire)"
            />
            <ActivityRow
              icon="mega"
              title="Reprise du chapelet médité"
              sub="par EAP"
              status="published"
              time="hier"
              color="var(--p-stcesaire)"
              last
            />
          </div>
        </div>
      </div>

      <CFab label="Créer" href="/c/annonces/nouvelle" />
      <CNavbar active="accueil" role="pretre" badge={{ contenu: 3 }} />
    </CFrame>
  )
}
