import Link from 'next/link'
import { CalendarDays, ArrowRight } from 'lucide-react'

/** Empty state calendrier — réécrit aux tokens Ollio (B5, audit 2026-06-19) :
 *  fini l'emoji 📅, les tokens shadcn morts et la ghost-card. Icône Lucide dans
 *  une pastille neutre, pas de carte, et une sortie concrète (horaires de messe). */
export function EmptyCalendrier({ paroisse }: { paroisse?: string }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: '56px 24px',
      }}
    >
      <span
        aria-hidden="true"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 56,
          height: 56,
          borderRadius: 16,
          background: 'var(--c-neutral-100)',
          color: 'var(--c-text-muted)',
          marginBottom: 16,
        }}
      >
        <CalendarDays size={26} strokeWidth={2} />
      </span>
      <h3
        style={{
          fontSize: 18,
          fontWeight: 600,
          color: 'var(--c-text)',
          letterSpacing: '-0.01em',
          margin: 0,
          maxWidth: 360,
        }}
      >
        Aucun événement à venir{paroisse ? ` à ${paroisse}` : ''}
      </h3>
      <p
        style={{
          fontSize: 15,
          lineHeight: 1.55,
          color: 'var(--c-text-muted)',
          maxWidth: 360,
          marginTop: 8,
        }}
      >
        De nouveaux rendez-vous paraîtront ici. En attendant, retrouvez les horaires de messe de vos
        paroisses.
      </p>
      <Link
        href="/paroisses"
        style={{
          marginTop: 18,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          minHeight: 44,
          padding: '0 18px',
          borderRadius: 12,
          background: 'var(--c-primary)',
          color: '#ffffff',
          fontSize: 15,
          fontWeight: 600,
          textDecoration: 'none',
        }}
      >
        Voir les horaires de messe
        <ArrowRight size={16} strokeWidth={2.5} aria-hidden="true" />
      </Link>
    </div>
  )
}
