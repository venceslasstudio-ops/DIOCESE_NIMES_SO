import { Calendar, ChevronRight, Megaphone } from 'lucide-react'
import { Display } from '@/components/ui/display'
import { RoleBadge } from '@/components/ui/role-badge'
import { ParishChip } from '@/components/ui/parish-chip'
import { StatusChip } from '@/components/ui/status-chip'
import { CSecH, ActivityRow } from '@/components/shell/c-section'
import { CFab } from '@/components/shell/c-fab'
import { CTopBar } from '@/components/shell/c-top-bar'

export const dynamic = 'force-dynamic'

export default function DashboardContribPage() {
  return (
    <>
      <CTopBar badge={2} user={{ name: 'Claire Roux', color: 'var(--p-nde)' }} />
      <main className="contrib-scroll">
        <section style={{ padding: '0 16px 6px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginBottom: 6,
            }}
          >
            <RoleBadge role="contributeur" />
            <ParishChip slug="nde" small short />
          </div>
          <Display size={26}>
            Bonjour <span className="display-italic">Claire</span>,
          </Display>
          <p className="body-sm" style={{ marginTop: 8 }}>
            Vous êtes bénévole à Notre-Dame des Enfants.{' '}
            <strong style={{ color: 'var(--c-text)' }}>1 contenu refusé</strong> à corriger,{' '}
            <strong style={{ color: 'var(--c-text)' }}>2 en attente</strong> de validation.
          </p>
        </section>

        <CSecH title="Mes brouillons" action="3 →" />
        <div
          style={{
            padding: '0 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div
            className="surface"
            style={{
              padding: 12,
              borderLeft: '3px solid var(--c-warning)',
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
              <StatusChip status="rejected" />
              <span style={{ fontSize: 10, color: 'var(--c-text-muted)' }}>il y a 1 h</span>
            </div>
            <div style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.25 }}>
              Repas partagé après la messe
            </div>
            <div
              style={{
                fontSize: 11,
                color: 'var(--c-warning)',
                marginTop: 6,
                fontStyle: 'italic',
                lineHeight: 1.4,
              }}
            >
              « Préciser la date svp + horaire de fin pour la logistique. — P. Marc »
            </div>
            <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
              <button
                className="btn btn-primary"
                style={{ height: 32, fontSize: 10.5, padding: '0 14px' }}
              >
                Corriger
              </button>
            </div>
          </div>

          <div className="surface" style={{ padding: 12 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                marginBottom: 6,
              }}
            >
              <StatusChip status="pending" />
              <span style={{ fontSize: 10, color: 'var(--c-text-muted)' }}>il y a 6 h</span>
            </div>
            <div style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.25 }}>
              Kermesse paroissiale 2026 — appel aux bénévoles
            </div>
            <div style={{ fontSize: 11, color: 'var(--c-text-muted)', marginTop: 4 }}>
              Envoyée à P. Marc pour validation.
            </div>
          </div>

          <div className="surface" style={{ padding: 12 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                marginBottom: 6,
              }}
            >
              <StatusChip status="draft" />
              <span style={{ fontSize: 10, color: 'var(--c-text-muted)' }}>il y a 3 j</span>
            </div>
            <div style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.25 }}>
              Mission accueil dimanche
            </div>
            <div style={{ fontSize: 11, color: 'var(--c-text-muted)', marginTop: 4 }}>
              Sauvegardé automatiquement. Continuer la rédaction.
            </div>
          </div>
        </div>

        <CSecH title="Mes publications" action="Voir stats →" />
        <div style={{ padding: '0 16px' }}>
          <div className="surface" style={{ padding: '0 14px' }}>
            <ActivityRow
              icon={<Megaphone size={14} />}
              title="Reprise des ateliers caté"
              sub="42 vues · 8 réactions"
              status={<StatusChip status="published" />}
              time="2 j"
              color="var(--p-nde)"
            />
            <ActivityRow
              icon={<Calendar size={14} />}
              title="Brunch des familles"
              sub="71 vues · 14 inscriptions"
              status={<StatusChip status="published" />}
              time="5 j"
              color="var(--p-nde)"
            />
            <ActivityRow
              icon={<Megaphone size={14} />}
              title="Préparation Première Communion"
              sub="38 vues · 6 réactions"
              status={<StatusChip status="published" />}
              time="1 sem."
              color="var(--p-nde)"
            />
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
                Mettre à jour les horaires d&apos;été
              </div>
              <div style={{ fontSize: 10.5, color: 'var(--c-secondary)' }}>
                P. Marc a demandé une révision avant le 1er juin.
              </div>
            </div>
            <ChevronRight size={14} color="var(--c-primary)" />
          </div>
        </div>
      </main>
      <CFab label="Nouvelle annonce" href="/contenu/annonces/nouvelle" />
    </>
  )
}
