'use client'

import React, { memo } from 'react'

import { EquipeCard } from './equipe-card'
import type { TeamMember } from '@/lib/equipe/get-all-team-members'

export interface EquipeGroupSectionProps {
  title: string
  members: TeamMember[]
}

function EquipeGroupSectionImpl({ title, members }: EquipeGroupSectionProps) {
  return (
    <section className="mb-10">
      <h2 className="mb-4 text-xl font-semibold text-[var(--color-text-primary)]">{title}</h2>
      <div
        className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
        role="list"
        aria-label={`Membres de ${title}`}
      >
        {members.map((member) => (
          <div key={member.id} role="listitem">
            <EquipeCard member={member} />
          </div>
        ))}
      </div>
    </section>
  )
}

export const EquipeGroupSection = memo(EquipeGroupSectionImpl)
