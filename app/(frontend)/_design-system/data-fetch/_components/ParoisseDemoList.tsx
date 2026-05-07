'use client'

import type { Serialized } from '@/lib/payload/serialize'
import type { Paroisse } from '@/lib/payload'

type Props = {
  paroisses: Serialized<Paroisse>[]
}

export default function ParoisseDemoList({ paroisses }: Props) {
  return (
    <ul className="space-y-3">
      {paroisses.length === 0 && (
        <li className="text-gray-400 italic">Aucune paroisse — la DB est peut-être vide.</li>
      )}
      {paroisses.map((p) => (
        <li key={String(p.id)} className="rounded-lg border p-4">
          <p className="font-semibold">{p.nom ?? '(sans nom)'}</p>
          <p className="text-xs text-gray-400">
            slug : {String(p.slug ?? '—')} — createdAt : {String(p.createdAt ?? '—')}
          </p>
        </li>
      ))}
    </ul>
  )
}
