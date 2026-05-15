import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { createAdminClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { traiterSignalement } from '@/app/actions/traiter-signalement'

export const metadata = {
  title: 'Modération — Messages signalés',
}

export default async function ModerationMessageriePage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>
}) {
  const user = await getCurrentUser()
  if (!user || !['moderateur', 'pretre', 'super-admin'].includes(user.role)) {
    redirect('/admin')
  }

  const params = await searchParams
  const page = parseInt(params.page ?? '1', 10)
  const pageSize = 20
  const offset = (page - 1) * pageSize

  const adminClient = createAdminClient()

  interface FlaggedMessage {
    id: string
    content: string
    created_at: string
    nb_signalements: number
    conversation_id: string
    sender_id: string
  }

  const { data: rawMessages, error } = await adminClient
    .from('messages')
    .select('id, content, created_at, nb_signalements, conversation_id, sender_id')
    .eq('flagge', true)
    .is('deleted_at', null)
    .order('nb_signalements', { ascending: false })
    .range(offset, offset + pageSize - 1)

  const messages: FlaggedMessage[] | null = rawMessages

  const { count } = await adminClient
    .from('messages')
    .select('*', { count: 'exact', head: true })
    .eq('flagge', true)
    .is('deleted_at', null)

  const total = count ?? 0
  const totalPages = Math.ceil(total / pageSize)

  return (
    <div className="p-6">
      <h1 className="mb-6 text-2xl font-bold">Modération — Messages signalés</h1>

      {error ? <p className="text-destructive">Erreur lors du chargement des messages.</p> : null}

      {!messages || messages.length === 0 ? (
        <p className="text-muted-foreground">Aucun message signalé à traiter.</p>
      ) : (
        <div className="space-y-4">
          {messages.map((msg) => (
            <div key={msg.id} className="bg-card rounded-lg border p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <p className="mb-1 text-sm font-medium">
                    {msg.nb_signalements} signalement{msg.nb_signalements > 1 ? 's' : ''}
                  </p>
                  <p className="text-muted-foreground line-clamp-2 text-sm">{msg.content}</p>
                  <p className="text-muted-foreground mt-1 text-xs">
                    {new Date(msg.created_at).toLocaleString('fr-FR')}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <form
                    action={async () => {
                      'use server'
                      await traiterSignalement({ action: 'ignorer', messageId: msg.id })
                    }}
                  >
                    <button
                      type="submit"
                      className="hover:bg-muted rounded-md border px-3 py-1.5 text-sm transition-colors"
                    >
                      Ignorer
                    </button>
                  </form>
                  <form
                    action={async () => {
                      'use server'
                      await traiterSignalement({ action: 'supprimer', messageId: msg.id })
                    }}
                  >
                    <button
                      type="submit"
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90 rounded-md px-3 py-1.5 text-sm transition-colors"
                    >
                      Supprimer
                    </button>
                  </form>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 ? (
        <div className="mt-6 flex items-center justify-center gap-2">
          {page > 1 ? (
            <Link
              href={`/admin/moderation-messagerie?page=${String(page - 1)}`}
              className="hover:bg-muted rounded-md border px-3 py-1.5 text-sm transition-colors"
            >
              Précédent
            </Link>
          ) : null}
          <span className="text-muted-foreground text-sm">
            Page {page} sur {totalPages}
          </span>
          {page < totalPages ? (
            <Link
              href={`/admin/moderation-messagerie?page=${String(page + 1)}`}
              className="hover:bg-muted rounded-md border px-3 py-1.5 text-sm transition-colors"
            >
              Suivant
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
