'use client'

import { useState } from 'react'
import { Button } from '../../ui/button'
import { HomelieCard } from './homelie-card'
import type { Homely as Homelie } from '../../../payload-types'
import { loadMoreHomelies } from '../../../app/actions/load-more-homelies'
import { toast } from 'sonner'
import type { ParoisseSlug } from '../../../lib/feed/params-homelies'

interface Props {
  cursor: string
  paroisse?: ParoisseSlug
  pretre?: string
}

export function LoadMoreButton({ cursor: initialCursor, paroisse, pretre }: Props) {
  const [loading, setLoading] = useState(false)
  const [cursor, setCursor] = useState<string | null>(initialCursor)
  const [docs, setDocs] = useState<Homelie[]>([])

  if (!cursor) return null

  const handleLoadMore = async () => {
    setLoading(true)
    try {
      const result = await loadMoreHomelies({ cursor, paroisse, pretre })
      if (!result.ok) {
        toast.error(result.error || 'Erreur lors du chargement')
        return
      }
      setDocs((prev) => [...prev, ...result.docs])
      setCursor(result.nextCursor)
    } catch (e) {
      toast.error('Erreur réseau.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {docs.length > 0 && (
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {docs.map((homelie) => (
            <HomelieCard
              key={homelie.id}
              homelie={homelie}
              showParoisse={!paroisse || paroisse === 'toutes'}
            />
          ))}
        </div>
      )}
      <div className="mt-6 flex justify-center">
        <Button
          variant="outline"
          onClick={handleLoadMore}
          disabled={loading}
          aria-busy={loading}
        >
          {loading ? 'Chargement...' : 'Charger plus'}
        </Button>
      </div>
    </>
  )
}
