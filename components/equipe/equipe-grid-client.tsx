'use client'

import React, { memo, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'

import { EquipeGrid } from './equipe-grid'
import type { TeamMember } from '@/lib/equipe/get-all-team-members'

export interface EquipeGridClientProps {
  members: TeamMember[]
}

function EquipeGridClientImpl({ members }: EquipeGridClientProps) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const handleClear = useCallback(() => {
    const params = new URLSearchParams(searchParams.toString())
    params.delete('paroisse')
    params.delete('categorie')
    router.replace(`?${params.toString()}`, { scroll: false })
  }, [router, searchParams])

  return <EquipeGrid members={members} onClearFilters={handleClear} />
}

export const EquipeGridClient = memo(EquipeGridClientImpl)
