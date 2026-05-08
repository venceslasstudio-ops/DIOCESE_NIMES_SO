import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { UserMenu } from '@/components/auth/user-menu'
import { VieParoisseToggle } from '@/components/vie-paroisse/vie-paroisse-toggle'

export default async function ParametresPage() {
  const user = await getCurrentUser()

  return (
    <section className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="font-display mb-6 text-2xl font-semibold text-[var(--color-text-primary)]">
        Paramètres
      </h1>

      {user ? (
        <div className="space-y-6">
          <div>
            <h2 className="mb-2 text-xs font-semibold tracking-widest text-[var(--color-text-primary)]/50 uppercase">
              Compte
            </h2>
            <UserMenu nom={user.nom} email={user.email} />
          </div>
          <p className="text-sm text-[var(--color-text-primary)]/60">
            Profil, notifications et préférences seront disponibles bientôt.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-[var(--color-text-primary)]/80">
            Connectez-vous pour accéder à vos paramètres.
          </p>
          <a
            href="/connexion"
            className="inline-block rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-[var(--color-background)]"
          >
            Se connecter
          </a>
        </div>
      )}
      <div className="mt-8">
        <h2 className="mb-3 text-xs font-semibold tracking-widest text-[var(--color-text-primary)]/50 uppercase">
          Confidentialité et affichage
        </h2>
        <div className="space-y-3">
          <VieParoisseToggle />
        </div>
      </div>
    </section>
  )
}
