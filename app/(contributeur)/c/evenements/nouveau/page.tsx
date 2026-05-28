import Link from 'next/link'

import {
  CFrame,
  Field,
  SavedBanner,
  StatusBar,
  StickyBar,
} from '@/components/contributeur/primitives'
import { I } from '@/components/contributeur/icons'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Nouvel événement' }

const TYPES = [
  { i: <I.bread size={14} />, t: 'Messe' },
  { i: <I.water size={14} />, t: 'Sacrement' },
  { i: <I.flame size={14} />, t: 'Retraite', on: true },
  { i: <I.people size={14} />, t: 'Kermesse' },
  { i: <I.book size={14} />, t: 'Réunion' },
  { i: <I.candle size={14} />, t: 'Autre' },
]

export default function EventCreatePage() {
  return (
    <CFrame>
      <StatusBar />
      <div style={{ padding: '8px 14px 8px', display: 'flex', alignItems: 'center', gap: 10 }}>
        <Link
          href="/c/evenements"
          aria-label="Fermer"
          style={{
            width: 36,
            height: 36,
            borderRadius: 12,
            background: 'var(--c-surface)',
            border: '1px solid var(--c-border)',
            display: 'grid',
            placeItems: 'center',
            color: 'var(--c-primary)',
            textDecoration: 'none',
          }}
        >
          <I.close size={18} />
        </Link>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: 'var(--ff-display)', fontSize: 16, fontWeight: 500 }}>
            Nouvel événement
          </div>
          <SavedBanner text="Enregistré · 12 s" />
        </div>
      </div>

      <div className="c-scroll" style={{ paddingBottom: 110 }}>
        <div style={{ padding: '4px 16px' }}>
          <Field label="Type" required>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {TYPES.map((tt) => (
                <span
                  key={tt.t}
                  className={tt.on ? 'chip dark' : 'chip outline'}
                  style={{ height: 30, padding: '0 11px' }}
                >
                  {tt.i} {tt.t}
                </span>
              ))}
            </div>
          </Field>

          <Field label="Titre" required>
            <input className="input" defaultValue="Retraite de Pentecôte au monastère de Solan" />
          </Field>

          <Field label="Description">
            <textarea
              className="textarea"
              defaultValue="Trois jours de silence et de prière au monastère orthodoxe de Solan. Ouvert à tous les paroissiens — départ en covoiturage."
            />
          </Field>

          <Field label="Date · début" required>
            <div className="input" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <I.calendar size={14} color="var(--c-primary)" />
              <span style={{ fontSize: 13 }}>Vendredi 6 juin 2026 — 14:00</span>
            </div>
          </Field>
          <Field label="Date · fin" required>
            <div className="input" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <I.calendar size={14} color="var(--c-primary)" />
              <span style={{ fontSize: 13 }}>Dimanche 8 juin 2026 — 17:00</span>
            </div>
          </Field>

          <Field label="Lieu">
            <input className="input" defaultValue="Monastère de Solan, La Bastide-d'Engras (30)" />
          </Field>

          <Field label="Récurrence" hint="Optionnel">
            <div style={{ display: 'flex', gap: 6 }}>
              {['Pas de répétition', 'Hebdo.', 'Mensuel', 'Personnalisé'].map((r, i) => (
                <span key={r} className={i === 0 ? 'chip dark' : 'chip outline'}>
                  {r}
                </span>
              ))}
            </div>
          </Field>

          <Field label="Paroisse(s)" required>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <span className="chip dark">Toutes les 5 paroisses ×</span>
              <span className="chip outline">Modifier</span>
            </div>
          </Field>

          <Field label="Inscription requise">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '12px 14px',
                background: 'var(--c-surface)',
                border: '1px solid var(--c-border)',
                borderRadius: 12,
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 500 }}>Inscription en ligne</div>
              <div className="toggle on">
                <div className="knob" />
              </div>
            </div>
            <div
              style={{
                padding: 14,
                marginTop: 6,
                background: 'var(--c-surface-2)',
                borderRadius: 12,
                display: 'flex',
                gap: 12,
              }}
            >
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 11, fontWeight: 600, marginBottom: 4 }}>Places max</div>
                <input
                  className="input"
                  style={{ height: 38, fontFamily: 'var(--ff-mono)' }}
                  defaultValue="24"
                />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 11, fontWeight: 600, marginBottom: 4 }}>
                  Liste d&apos;attente
                </div>
                <div style={{ height: 38, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div className="toggle on" style={{ width: 30, height: 18 }}>
                    <div className="knob" style={{ width: 14, height: 14, left: 14 }} />
                  </div>
                  <span style={{ fontSize: 11, color: 'var(--c-text-muted)' }}>Activée</span>
                </div>
              </div>
            </div>
          </Field>

          <Field label="Rappels push" hint="Configurables">
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <span className="chip dark">J-7</span>
              <span className="chip dark">J-1</span>
              <span className="chip outline">H-2</span>
              <span className="chip outline">+ Personnaliser</span>
            </div>
          </Field>

          <Field label="Visibilité" required>
            <div style={{ display: 'flex', gap: 6 }}>
              {['Public', 'Connecté', 'Vérifié uniqu.'].map((v, i) => (
                <span
                  key={v}
                  className={i === 1 ? 'chip dark' : 'chip outline'}
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  {v}
                </span>
              ))}
            </div>
          </Field>
        </div>
      </div>

      <StickyBar
        left={
          <button type="button" className="btn btn-secondary" style={{ padding: '0 16px' }}>
            Brouillon
          </button>
        }
        right={
          <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
            Publier l&apos;événement
          </button>
        }
      />
    </CFrame>
  )
}
