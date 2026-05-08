'use client'

import type { Serialized } from '@/lib/payload/serialize'
import type { Paroisse } from '@/lib/payload'

interface Props {
  paroisses: Serialized<Paroisse>[]
}

export default function ParoisseDemoList({ paroisses }: Props) {
  return (
    <ul className="space-y-3">
      {paroisses.length === 0 ? (
        <li className="text-gray-400 italic">Aucune paroisse — la DB est peut-être vide.</li>
      ) : null}
      {paroisses.map((p) => (
        <li key={String(p.id)} className="rounded-lg border p-4">
          <p className="font-semibold">{p.nom}</p>
          <p className="text-xs text-gray-400">
            slug : {p.slug} — createdAt : {p.createdAt}
          </p>
        </li>
      ))}
    </ul>
  )
}
