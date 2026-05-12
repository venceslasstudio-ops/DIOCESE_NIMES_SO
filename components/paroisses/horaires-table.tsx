'use client'

import { useState, useEffect } from 'react'
import type { Horaires } from '../../lib/validation/horaires'

interface HorairesTableProps {
  horairesEte: unknown
  horairesHiver: unknown
  horairesActifs?: 'ete' | 'hiver' | null
  adoration?: string | null
  confession?: string | null
  chapelet?: string | null
}

const JOUR_LABELS: Record<string, string> = {
  lundi: 'Lundi',
  mardi: 'Mardi',
  mercredi: 'Mercredi',
  jeudi: 'Jeudi',
  vendredi: 'Vendredi',
  samedi: 'Samedi',
  dimanche: 'Dimanche',
}

function isHoraires(val: unknown): val is Horaires {
  if (val == null || typeof val !== 'object' || Array.isArray(val)) return false
  const v = val as Record<string, unknown>
  return (
    ('samedi' in v && typeof v.samedi === 'string') ||
    ('dimanche' in v && typeof v.dimanche === 'string') ||
    ('semaine' in v && Array.isArray(v.semaine))
  )
}

function formatHeure(heure: string | null | undefined): string {
  if (!heure) return ''
  return heure.replace(':', 'h')
}

function HorairesContent({ horaires }: { horaires: Horaires }) {
  return (
    <dl className="space-y-3 text-sm">
      {horaires.samedi ? (
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-muted-foreground">Messe du samedi</dt>
          <dd className="font-medium">{formatHeure(horaires.samedi)}</dd>
        </div>
      ) : null}
      {horaires.dimanche ? (
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-muted-foreground">Messe dominicale</dt>
          <dd className="font-medium">{formatHeure(horaires.dimanche)}</dd>
        </div>
      ) : null}
      {horaires.semaine.map((entry) => (
        <div key={entry.jour} className="flex items-baseline justify-between gap-4">
          <dt className="text-muted-foreground">{JOUR_LABELS[entry.jour] ?? entry.jour}</dt>
          <dd className="font-medium">{formatHeure(entry.heure)}</dd>
        </div>
      ))}
    </dl>
  )
}

export function HorairesTable({
  horairesEte,
  horairesHiver,
  horairesActifs,
  adoration,
  confession,
  chapelet,
}: HorairesTableProps) {
  const hasEte = isHoraires(horairesEte)
  const hasHiver = isHoraires(horairesHiver)

  const [season, setSeason] = useState<'ete' | 'hiver'>(horairesActifs ?? 'hiver')
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    setHydrated(true)
    const saved = localStorage.getItem('paroisse_horaires_season') as 'ete' | 'hiver' | null
    if (saved === 'ete' || saved === 'hiver') {
      setSeason(saved)
    }
  }, [])

  useEffect(() => {
    if (hydrated) {
      localStorage.setItem('paroisse_horaires_season', season)
    }
  }, [season, hydrated])

  const currentHoraires = season === 'ete' ? horairesEte : horairesHiver
  const hasCurrent = isHoraires(currentHoraires)

  const extras = [
    { label: 'Adoration', value: adoration },
    { label: 'Confession', value: confession },
    { label: 'Chapelet', value: chapelet },
  ].filter((e) => !!e.value)

  return (
    <section aria-labelledby="horaires-heading">
      <h2 id="horaires-heading" className="font-display text-xl font-semibold md:text-2xl">
        Horaires
      </h2>

      {/* Season toggle */}
      {hasEte && hasHiver ? (
        <div className="mt-3 flex gap-2" role="tablist" aria-label="Saisons des horaires">
          <button
            role="tab"
            aria-selected={season === 'ete'}
            onClick={() => {
              setSeason('ete')
            }}
            className={`focus-visible:ring-ring rounded-lg px-3 py-1.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 ${
              season === 'ete'
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-accent'
            }`}
          >
            Été
            {horairesActifs === 'ete' ? (
              <span className="ml-1.5 text-[10px] opacity-80">●</span>
            ) : null}
          </button>
          <button
            role="tab"
            aria-selected={season === 'hiver'}
            onClick={() => {
              setSeason('hiver')
            }}
            className={`focus-visible:ring-ring rounded-lg px-3 py-1.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 ${
              season === 'hiver'
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-accent'
            }`}
          >
            Hiver
            {horairesActifs === 'hiver' ? (
              <span className="ml-1.5 text-[10px] opacity-80">●</span>
            ) : null}
          </button>
        </div>
      ) : null}

      {/* Active indicator */}
      {horairesActifs ? (
        <p className="text-muted-foreground mt-2 text-xs">
          Actuellement : horaires {horairesActifs === 'ete' ? "d'été" : "d'hiver"}
        </p>
      ) : null}

      {/* Schedule display */}
      <div className="mt-4 rounded-xl border p-4 md:p-5">
        {hasCurrent ? (
          <HorairesContent horaires={currentHoraires} />
        ) : (
          <p className="text-muted-foreground text-sm">
            Horaires non communiqués pour cette saison.
          </p>
        )}

        {/* Extras */}
        {extras.length > 0 ? (
          <dl className="border-border mt-4 space-y-2 border-t pt-4">
            {extras.map((extra) => (
              <div key={extra.label} className="flex items-baseline justify-between gap-4 text-sm">
                <dt className="text-muted-foreground">{extra.label}</dt>
                <dd className="font-medium">{extra.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
    </section>
  )
}
