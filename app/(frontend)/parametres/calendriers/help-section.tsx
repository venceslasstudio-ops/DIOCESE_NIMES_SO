'use client'

import { useState } from 'react'
import { ChevronDown } from 'lucide-react'

interface AccordionItemProps {
  title: string
  children: React.ReactNode
}

function AccordionItem({ title, children }: AccordionItemProps) {
  const [open, setOpen] = useState(false)
  const id = title.replace(/\s+/g, '-').toLowerCase()

  return (
    <div className="border-b border-[var(--color-border)]">
      <button
        type="button"
        onClick={() => {
          setOpen(!open)
        }}
        aria-expanded={open}
        aria-controls={`panel-${id}`}
        className="flex w-full items-center justify-between py-3 text-left text-sm font-medium text-[var(--color-text-primary)]"
      >
        {title}
        <ChevronDown
          size={16}
          aria-hidden="true"
          className={`shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open ? (
        <div id={`panel-${id}`} className="pb-4 text-sm text-[var(--color-text-primary)]/80">
          {children}
        </div>
      ) : null}
    </div>
  )
}

export function HelpSection() {
  return (
    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
      <AccordionItem title="iCloud / Apple Calendar (iPhone, iPad, Mac)">
        <ol className="list-decimal space-y-1 pl-5">
          <li>Copiez l&apos;URL du calendrier souhaité.</li>
          <li>Ouvrez l&apos;app Calendrier sur votre appareil Apple.</li>
          <li>
            Appuyez sur « Calendriers » en bas, puis « Ajouter un calendrier » → « Abonnement ».
          </li>
          <li>Collez l&apos;URL et appuyez sur « S&apos;abonner ».</li>
        </ol>
      </AccordionItem>

      <AccordionItem title="Google Calendar">
        <ol className="list-decimal space-y-1 pl-5">
          <li>Copiez l&apos;URL du calendrier souhaité.</li>
          <li>Allez sur Google Calendar sur ordinateur.</li>
          <li>Dans la barre latérale gauche, cliquez sur le « + » à côté de « Autres agendas ».</li>
          <li>Choisissez « À partir d&apos;une URL » et collez le lien.</li>
        </ol>
      </AccordionItem>

      <AccordionItem title="Outlook (Microsoft 365)">
        <ol className="list-decimal space-y-1 pl-5">
          <li>Copiez l&apos;URL du calendrier souhaité.</li>
          <li>Ouvrez Outlook Web et allez dans l&apos;onglet Calendrier.</li>
          <li>Cliquez sur « Ajouter un calendrier » → « Abonner depuis le Web ».</li>
          <li>Collez l&apos;URL et nommez le calendrier.</li>
        </ol>
      </AccordionItem>

      <AccordionItem title="Autre (Android, Thunderbird, etc.)">
        <ol className="list-decimal space-y-1 pl-5">
          <li>Copiez l&apos;URL du calendrier.</li>
          <li>
            Dans votre application agenda, cherchez « Ajouter un calendrier externe » ou «
            S&apos;abonner ».
          </li>
          <li>Collez l&apos;URL. Le format est iCal (.ics) standard.</li>
        </ol>
      </AccordionItem>
    </div>
  )
}
