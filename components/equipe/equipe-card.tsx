'use client'

import React, { memo } from 'react'
import Link from 'next/link'

import { UserAvatar } from '@/components/user/user-avatar'
import type { TeamMember } from '@/lib/equipe/get-all-team-members'

export interface EquipeCardProps {
  member: TeamMember
}

function EquipeCardImpl({ member }: EquipeCardProps) {
  const displayParoisses = member.paroissesAffichagePublic ?? []
  const mainParoisse = displayParoisses[0] ?? member.paroisse
  const extraCount = displayParoisses.length > 1 ? displayParoisses.length - 1 : 0

  const ariaLabel = `Voir le profil de ${member.nom}${member.jobTitle ? `, ${member.jobTitle}` : ''}${mainParoisse ? ` à ${mainParoisse.nom}` : ''}`

  return (
    <article className="group relative">
      <Link
        href={`/equipe/${member.slug ?? ''}`}
        aria-label={ariaLabel}
        className="flex flex-col items-center rounded-lg border border-[var(--color-border)]/30 bg-[var(--color-surface)]/5 p-4 pt-6 pb-12 transition-all duration-200 ease-out hover:bg-[var(--color-surface)]/10 hover:shadow-md focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
      >
        <UserAvatar
          user={{
            nom: member.nom,
            photoUrl: member.photoUrl,
            photoSaintSlug: member.photoSaintSlug,
          }}
          size="xl"
          className="mb-3"
        />
        <h3 className="text-center text-base font-bold text-[var(--color-text-primary)]">
          {member.nom}
        </h3>
        {member.jobTitle ? (
          <p className="mt-1 text-center text-[13px] text-[var(--color-text-primary)]/70 italic">
            {member.jobTitle}
          </p>
        ) : null}
        <span
          className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-[var(--color-primary)] transition-transform duration-150 group-hover:translate-x-0.5"
          aria-hidden="true"
        >
          →
        </span>
      </Link>

      {mainParoisse ? (
        <Link
          href={`/paroisses/${mainParoisse.slug}`}
          className="absolute bottom-3 left-1/2 z-10 inline-flex -translate-x-1/2 items-center gap-1 rounded-full border border-[var(--color-border)]/40 bg-[var(--color-background)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-primary)]/80 hover:bg-[var(--color-surface)]/10 focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          onClick={(e) => {
            e.stopPropagation()
          }}
          aria-label={`Voir la paroisse ${mainParoisse.nom}`}
        >
          <span>{mainParoisse.nom}</span>
          {extraCount > 0 ? (
            <span className="text-[var(--color-text-primary)]/50">+ {extraCount} autres</span>
          ) : null}
        </Link>
      ) : null}
    </article>
  )
}

export const EquipeCard = memo(EquipeCardImpl)
