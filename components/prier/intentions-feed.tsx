import { getPayload } from '@/lib/payload/getPayloadHMR'
import { Flame } from 'lucide-react'

interface Intention {
  id: string
  texte: string
  anonyme?: boolean | null
  prenom?: string | null
}

export default async function IntentionsFeed() {
  const payload = await getPayload()

  const result = await payload.find({
    collection: 'intentions-priere',
    where: {
      statut: {
        equals: 'approved',
      },
    },
    sort: '-createdAt',
    limit: 50,
    depth: 0,
  })

  const intentions = result.docs as unknown as Intention[]

  if (intentions.length === 0) {
    return (
      <div
        style={{
          textAlign: 'center',
          padding: '32px 16px',
          color: 'var(--c-text-muted)',
          fontSize: 15,
          lineHeight: 1.55,
        }}
      >
        Aucune intention pour le moment. Soyez le premier à confier une intention.
      </div>
    )
  }

  // F4 — migré de shadcn Card (classes mortes) vers tokens Ollio, registre
  // éditorial chaleureux du cluster Prier (citation italique + flamme douce).
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {intentions.map((intention) => (
        <article
          key={intention.id}
          style={{
            display: 'flex',
            gap: 14,
            padding: 18,
            borderRadius: 12,
            background: 'var(--c-surface)',
            border: '1px solid var(--c-divider)',
          }}
        >
          <span
            aria-hidden="true"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 36,
              height: 36,
              flexShrink: 0,
              borderRadius: 9999,
              background: 'var(--c-or-soft)',
              color: 'var(--c-or)',
            }}
          >
            <Flame size={18} strokeWidth={2} />
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p
              style={{
                margin: 0,
                fontFamily: 'var(--ff-display)',
                fontStyle: 'italic',
                fontSize: 16,
                lineHeight: 1.55,
                color: 'var(--c-text)',
                whiteSpace: 'pre-wrap',
                textWrap: 'pretty',
              }}
            >
              « {intention.texte} »
            </p>
            <p
              style={{
                margin: '10px 0 0',
                fontSize: 13,
                color: 'var(--c-text-muted)',
              }}
            >
              — {intention.anonyme ? 'Anonyme' : intention.prenom}
            </p>
          </div>
        </article>
      ))}
    </div>
  )
}
