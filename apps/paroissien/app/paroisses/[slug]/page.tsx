import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { getParoisseBySlug } from '../../../lib/data/get-paroisses'
import {
  IconChevLeft,
  IconMapPin,
  IconPhone,
  IconMail,
} from '../../../components/design-system/primitives'

export const dynamic = 'force-dynamic'

const PAROISSE_SLUGS = [
  'bethleem',
  'notre-dame-des-enfants',
  'caissargues',
  'saint-pierre',
  'saint-cesaire',
]

export function generateStaticParams() {
  return PAROISSE_SLUGS.map((slug) => ({ slug }))
}

const DAY_FR: Record<string, string> = {
  lundi: 'Lundi',
  mardi: 'Mardi',
  mercredi: 'Mercredi',
  jeudi: 'Jeudi',
  vendredi: 'Vendredi',
  samedi: 'Samedi',
  dimanche: 'Dimanche',
}

interface HoraireEntry {
  jour: string
  heure: string
}
interface HorairesShape {
  samedi?: string
  dimanche?: string
  semaine?: HoraireEntry[]
}

function parseHoraires(raw: unknown): HorairesShape | null {
  if (!raw || typeof raw !== 'object') return null
  const o = raw as Record<string, unknown>
  const out: HorairesShape = {}
  if (typeof o.samedi === 'string') out.samedi = o.samedi
  if (typeof o.dimanche === 'string') out.dimanche = o.dimanche
  if (Array.isArray(o.semaine)) {
    out.semaine = o.semaine
      .filter((e): e is HoraireEntry => {
        const ent = e as Record<string, unknown>
        return typeof ent?.jour === 'string' && typeof ent?.heure === 'string'
      })
      .map((e) => ({ jour: e.jour, heure: e.heure }))
  }
  return out
}

function formatHeure(hhmm: string): string {
  const [hh, mm] = hhmm.split(':')
  if (!hh) return hhmm
  if (mm === '00' || !mm) return `${Number(hh)} h`
  return `${Number(hh)} h ${mm}`
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const paroisse = await getParoisseBySlug(slug).catch(() => null)
  if (!paroisse) {
    return { title: 'Paroisse — Nîmes Sud-Ouest' }
  }
  return {
    title: `Paroisse ${paroisse.nom} — Messes, événements, contact`,
    description: `Vie de la paroisse ${paroisse.nom} : prochaines messes, contacts.`,
  }
}

export default async function ParoisseSlugPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const paroisse = await getParoisseBySlug(slug).catch(() => null)
  if (!paroisse) notFound()

  const horaires = parseHoraires(
    paroisse.horairesActifs === 'ete' ? paroisse.horairesEte : paroisse.horairesHiver,
  )

  const horairesRows: [string, string][] = []
  if (horaires) {
    if (horaires.dimanche) horairesRows.push(['Dimanche', formatHeure(horaires.dimanche)])
    if (horaires.samedi) horairesRows.push(['Samedi', formatHeure(horaires.samedi)])
    for (const e of horaires.semaine ?? []) {
      horairesRows.push([DAY_FR[e.jour] ?? e.jour, formatHeure(e.heure)])
    }
  }

  const couleur = paroisse.couleur ?? 'var(--p-bethleem)'

  return (
    <div style={{ paddingBottom: 48 }}>
      {/* Back button */}
      <div style={{ position: 'fixed', top: 12, left: 12, zIndex: 20 }}>
        <Link
          href="/"
          aria-label="Retour à l'accueil"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 36,
            height: 36,
            borderRadius: 18,
            background: 'rgba(255,255,255,0.85)',
            backdropFilter: 'blur(20px)',
            color: 'var(--c-text)',
            textDecoration: 'none',
          }}
        >
          <IconChevLeft size={20} />
        </Link>
      </div>

      {/* Hero */}
      <div
        style={{
          height: 200,
          position: 'relative',
          background: `linear-gradient(180deg, color-mix(in srgb, ${couleur} 30%, transparent) 0%, transparent 60%),
            repeating-linear-gradient(45deg, ${couleur}, ${couleur} 12px, color-mix(in srgb, ${couleur} 80%, #fff) 12px, color-mix(in srgb, ${couleur} 80%, #fff) 24px)`,
          display: 'flex',
          alignItems: 'flex-end',
          padding: 20,
        }}
      >
        <div style={{ color: '#fff' }}>
          <span
            className="pill"
            style={{
              background: 'rgba(255,255,255,0.85)',
              color: couleur,
              borderColor: 'transparent',
              fontWeight: 600,
            }}
          >
            <span className="dot" style={{ background: couleur }} />
            {paroisse.nom}
          </span>
          <h1
            style={{
              fontFamily: 'var(--ff-display)',
              fontSize: 28,
              fontWeight: 600,
              lineHeight: 1.1,
              letterSpacing: '-0.02em',
              color: '#fff',
              margin: '10px 0 0',
            }}
          >
            Paroisse {paroisse.nom}
          </h1>
          {paroisse.adresse ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 12.5,
                marginTop: 4,
                opacity: 0.9,
              }}
            >
              <IconMapPin size={12} />
              {paroisse.adresse}
            </div>
          ) : null}
        </div>
      </div>

      {/* Horaires */}
      {horairesRows.length > 0 ? (
        <>
          <div style={{ padding: '20px 16px 8px' }}>
            <div className="micro">Horaires des messes</div>
          </div>
          <div style={{ padding: '0 16px' }}>
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              {horairesRows.map(([jour, heure], i) => (
                <div
                  key={jour}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '12px 14px',
                    borderBottom:
                      i < horairesRows.length - 1 ? '0.5px solid var(--c-divider)' : 'none',
                    fontSize: 13.5,
                  }}
                >
                  <span>{jour}</span>
                  <span style={{ fontFamily: 'var(--ff-mono)', fontWeight: 500 }}>{heure}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : null}

      {/* Contact */}
      {paroisse.telephone || paroisse.email ? (
        <>
          <div style={{ padding: '20px 16px 8px' }}>
            <div className="micro">Contact</div>
          </div>
          <div style={{ padding: '0 16px 24px' }}>
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              {paroisse.telephone ? (
                <a
                  href={`tel:${paroisse.telephone}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: 14,
                    borderBottom: paroisse.email ? '0.5px solid var(--c-divider)' : 'none',
                    textDecoration: 'none',
                    color: 'inherit',
                  }}
                >
                  <IconPhone size={18} color="var(--c-secondary)" />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 11, color: 'var(--c-text-muted)' }}>Téléphone</div>
                    <div style={{ fontFamily: 'var(--ff-mono)', fontSize: 14, fontWeight: 500 }}>
                      {paroisse.telephone}
                    </div>
                  </div>
                </a>
              ) : null}
              {paroisse.email ? (
                <a
                  href={`mailto:${paroisse.email}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: 14,
                    textDecoration: 'none',
                    color: 'inherit',
                  }}
                >
                  <IconMail size={18} color="var(--c-secondary)" />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 11, color: 'var(--c-text-muted)' }}>Email</div>
                    <div style={{ fontSize: 13.5 }}>{paroisse.email}</div>
                  </div>
                </a>
              ) : null}
            </div>
          </div>
        </>
      ) : null}
    </div>
  )
}
