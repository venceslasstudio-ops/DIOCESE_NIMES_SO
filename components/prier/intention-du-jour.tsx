import Link from 'next/link'
import { getIntentionDuJour } from '../../lib/prier/getIntentionDuJour'

export async function IntentionDuJour() {
  const intention = await getIntentionDuJour()

  return (
    <section className="mx-auto my-8 w-full max-w-4xl px-4 sm:px-6 lg:px-8">
      <div className="hover:shadow-primary/5 relative overflow-hidden rounded-2xl border border-white/20 bg-white/10 p-6 shadow-2xl backdrop-blur-md transition-all duration-300 sm:p-8 dark:border-white/10 dark:bg-black/20">
        <div className="from-primary/10 pointer-events-none absolute inset-0 bg-gradient-to-br to-transparent" />

        <div className="relative z-10 flex flex-col items-center space-y-4 text-center">
          <h2 className="text-primary text-xl font-semibold tracking-wider text-balance uppercase sm:text-2xl">
            Intention du Jour
          </h2>

          <blockquote className="text-foreground max-w-2xl text-lg font-medium text-balance italic sm:text-xl">
            &quot;{intention.texte}&quot;
          </blockquote>

          <p className="text-muted-foreground text-sm font-medium">
            — {intention.anonyme || !intention.prenom ? 'Anonyme' : intention.prenom}
          </p>

          <div className="pt-4">
            <Link
              href="/prier/intentions"
              className="bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:ring-ring inline-flex h-10 items-center justify-center rounded-md px-6 text-sm font-medium shadow transition-colors focus-visible:ring-1 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
            >
              Déposer une intention
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
