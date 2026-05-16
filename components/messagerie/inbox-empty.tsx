import { ChatBubble } from '@/components/design-system/primitives'

export function InboxEmpty() {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '48px 16px',
        textAlign: 'center',
      }}
    >
      <div
        style={{
          width: 64,
          height: 64,
          borderRadius: '50%',
          background: 'var(--c-neutral-100)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 16,
        }}
      >
        <ChatBubble size={28} color="var(--c-text-muted)" />
      </div>
      <p
        style={{
          fontSize: 15,
          fontWeight: 600,
          color: 'var(--c-text)',
          margin: 0,
        }}
      >
        Aucun message pour l&apos;instant.
      </p>
      <p
        style={{
          fontSize: 13,
          color: 'var(--c-text-muted)',
          marginTop: 6,
          lineHeight: 1.5,
          maxWidth: 280,
        }}
      >
        Contactez un paroissien depuis une petite annonce !
      </p>
    </div>
  )
}
