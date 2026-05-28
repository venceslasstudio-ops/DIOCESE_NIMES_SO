import { Ban, ChevronRight, ImageIcon } from 'lucide-react'
import { Avatar } from '@/components/ui/avatar'
import { Field } from '@/components/ui/field'
import { ParishChip } from '@/components/ui/parish-chip'
import { SavedBanner } from '@/components/ui/saved-banner'
import { Toggle } from '@/components/ui/toggle'
import { StickyBar } from '@/components/shell/c-section'
import { CTopBar } from '@/components/shell/c-top-bar'

export const dynamic = 'force-dynamic'

const VISIBILITY = [
  {
    t: "Afficher dans l'app paroissien",
    s: 'Page « Équipe » publique',
    on: true,
  },
  {
    t: "Afficher l'email public",
    s: 'Pour les demandes paroissiens',
    on: true,
  },
  {
    t: 'Afficher le téléphone public',
    s: 'Désactivé par défaut',
    on: false,
  },
]

export default function MemberEditPage() {
  return (
    <>
      <CTopBar
        back
        title="Profil — édition"
        subtitle="Anne Cardes"
        action={<SavedBanner text="Sauvegardé · 4 s" />}
      />

      <main className="contrib-scroll" style={{ paddingBottom: 110 }}>
        <div style={{ padding: '0 16px 0', textAlign: 'center' }}>
          <div style={{ position: 'relative', display: 'inline-block' }}>
            <Avatar name="Anne Cardes" size={88} color="var(--p-nde)" />
            <button
              aria-label="Changer la photo"
              style={{
                position: 'absolute',
                bottom: 0,
                right: 0,
                width: 28,
                height: 28,
                borderRadius: 999,
                background: 'var(--c-primary)',
                color: '#F4EFE7',
                border: '2px solid var(--c-bg)',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <ImageIcon size={13} />
            </button>
          </div>
          <div
            style={{
              marginTop: 10,
              fontSize: 11,
              color: 'var(--c-primary)',
              textDecoration: 'underline',
            }}
          >
            Changer la photo
          </div>
        </div>

        <div style={{ padding: '20px 16px 0' }}>
          <Field label="Nom complet" required>
            <input className="input" defaultValue="Anne Cardes" />
          </Field>

          <Field label="Rôle pastoral" required>
            <div
              className="input"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <span style={{ fontSize: 13 }}>Catéchèse — primaire & première communion</span>
              <ChevronRight size={14} color="var(--c-text-muted)" />
            </div>
          </Field>

          <Field label="Paroisses affectées" required>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <ParishChip slug="bethleem" small short />
              <ParishChip slug="nde" small short />
              <span className="chip outline" style={{ fontSize: 9.5 }}>
                + Ajouter
              </span>
            </div>
          </Field>

          <Field label="Mission · activités">
            <textarea
              className="textarea"
              style={{ minHeight: 70 }}
              defaultValue="Caté primaire CM1-CM2, préparation à la première communion, formation des animateurs. Lien avec les écoles catholiques du secteur."
            />
          </Field>

          <Field label="Bio courte" hint="Visible aux paroissiens">
            <textarea
              className="textarea"
              style={{ minHeight: 60 }}
              defaultValue="Mère de 3 enfants, professeur des écoles à la retraite. Bénévole à la paroisse depuis 2014."
            />
          </Field>

          <div className="micro" style={{ color: 'var(--c-text-muted)', padding: '10px 0 8px' }}>
            Coordonnées
          </div>
          <Field label="E-mail" required>
            <input className="input" defaultValue="anne.cardes@nimes-sud.catholique.fr" />
          </Field>
          <Field label="Téléphone" hint="Pour l'équipe uniquement">
            <input className="input" defaultValue="06 12 34 56 78" />
          </Field>

          <div className="micro" style={{ color: 'var(--c-text-muted)', padding: '10px 0 8px' }}>
            Visibilité
          </div>
          {VISIBILITY.map((v, i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '12px 14px',
                background: 'var(--c-surface)',
                border: '1px solid var(--c-border)',
                borderRadius: 12,
                marginBottom: 8,
              }}
            >
              <div>
                <div style={{ fontSize: 13, fontWeight: 500 }}>{v.t}</div>
                <div
                  style={{
                    fontSize: 10.5,
                    color: 'var(--c-text-muted)',
                    marginTop: 2,
                  }}
                >
                  {v.s}
                </div>
              </div>
              <Toggle on={v.on} />
            </div>
          ))}

          <div style={{ padding: '20px 0 0' }}>
            <button
              className="btn btn-ghost btn-block"
              style={{
                color: 'var(--c-warning)',
                border: '1px solid var(--c-warning)',
                background: 'transparent',
              }}
            >
              <Ban size={14} /> Suspendre ce membre
            </button>
          </div>
        </div>
      </main>

      <StickyBar
        left={
          <button className="btn btn-secondary" style={{ padding: '0 16px' }}>
            Annuler
          </button>
        }
        right={
          <button className="btn btn-primary" style={{ flex: 1 }}>
            Enregistrer
          </button>
        }
      />
    </>
  )
}
