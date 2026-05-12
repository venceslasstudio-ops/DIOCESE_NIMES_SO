'use client'

import React, { memo } from 'react'

import { EquipeCard } from './equipe-card'
import { EquipeEmptyState } from './equipe-empty-state'
import type { TeamMember } from '@/lib/equipe/get-all-team-members'

export interface EquipeGridProps {
  members: TeamMember[]
  onClearFilters: () => void
}

function EquipeGridImpl({ members, onClearFilters }: EquipeGridProps) {
  if (members.length === 0) {
    return <EquipeEmptyState onClear={onClearFilters} />
  }

  return (
    <div
      className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
      role="list"
      aria-label="Membres de l'équipe"
    >
      {members.map((member) => (
        <div key={member.id} role="listitem">
          <EquipeCard member={member} />
        </div>
      ))}
    </div>
  )
}

export const EquipeGrid = memo(EquipeGridImpl)
