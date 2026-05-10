import { MessageCircle } from 'lucide-react'

export function InboxEmpty() {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
      <div className="bg-muted mb-4 flex h-16 w-16 items-center justify-center rounded-full">
        <MessageCircle className="text-muted-foreground h-8 w-8" />
      </div>
      <p className="text-foreground max-w-xs text-base font-medium">
        Aucun message pour l&apos;instant.
      </p>
      <p className="text-muted-foreground mt-1 text-sm">
        Contactez un paroissien depuis une petite annonce !
      </p>
    </div>
  )
}
