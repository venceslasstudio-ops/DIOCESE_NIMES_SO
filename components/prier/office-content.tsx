import { FadeGroup, FadeItem } from '@/components/effects'
import { LecturesIndisponibles } from '@/components/prier/prier-lectures'
import { getOfficeDuJour } from '@/lib/aelf/get-lectures'
import { OFFICE_LABELS, normalizeOffice } from '@/lib/aelf/offices'
import { sanitizeAelfHtml } from '@/lib/aelf/sanitize'
import type { OfficeName, OfficeSection } from '@/lib/aelf/types'

/**
 * Rendu d'un office de la Liturgie des Heures (laudes, vêpres, complies).
 * Les sections normalisées (offices.ts) sont rendues en cartes de lecture,
 * antiennes en exergue Fraunces italique avant leur psaume.
 */
export async function OfficeContent({ office, dateStr }: { office: OfficeName; dateStr: string }) {
  const data = await getOfficeDuJour(office, dateStr)

  if (data === null) {
    return <LecturesIndisponibles dateStr={dateStr} />
  }

  const sections = normalizeOffice(office, data.raw)

  if (sections.length === 0) {
    return <LecturesIndisponibles dateStr={dateStr} />
  }

  return (
    <section>
      <div className="px-4 pt-6 pb-2">
        <h3 className="font-display m-0 text-[22px] font-medium tracking-[-0.015em] text-[var(--c-text)]">
          {OFFICE_LABELS[office]}
        </h3>
        {data.informations.semaine ? (
          <p className="mt-1 mb-0 text-[12.5px] text-[var(--c-text-muted)]">
            {data.informations.semaine}
          </p>
        ) : null}
      </div>
      <FadeGroup className="px-4">
        {sections.map((section) => (
          <FadeItem key={section.id}>
            <OfficeSectionCard section={section} />
          </FadeItem>
        ))}
      </FadeGroup>
    </section>
  )
}

function OfficeSectionCard({ section }: { section: OfficeSection }) {
  return (
    <article
      className="mb-2.5 rounded-[14px] border border-[var(--c-border)] p-4"
      style={{
        background:
          section.kind === 'oraison'
            ? 'linear-gradient(180deg, var(--c-primary-soft) 0%, var(--c-surface) 55%)'
            : 'var(--c-surface)',
      }}
    >
      <div className="flex items-baseline justify-between gap-2">
        <p className="m-0 text-[10.5px] font-semibold tracking-[0.12em] text-[var(--c-secondary)] uppercase">
          {section.label}
        </p>
        {section.reference && !section.label.includes(section.reference) ? (
          <p className="m-0 text-[11.5px] whitespace-nowrap text-[var(--c-text-muted)]">
            {section.reference}
          </p>
        ) : null}
      </div>

      {section.antienne ? (
        <div className="lecture-antienne mt-3 flex gap-2">
          <span aria-hidden="true" className="text-[13px] text-[var(--c-sage)] not-italic">
            Ant.
          </span>
          <div
            className="[&_p]:m-0"
            dangerouslySetInnerHTML={{ __html: sanitizeAelfHtml(section.antienne) }}
          />
        </div>
      ) : null}

      <div
        className="lecture-prose mt-3"
        dangerouslySetInnerHTML={{ __html: sanitizeAelfHtml(section.html) }}
      />
    </article>
  )
}
