import Link from 'next/link'

import { SettingsShell } from '@/components/parametres/settings-shell'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Suppression confirmée — Paramètres',
}

export default function DeleteConfirmedPage() {
  return (
    <SettingsShell title="Suppression du compte" subtitle="Confirmation">
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 dark:border-amber-900/40 dark:bg-amber-900/10">
        <h2 className="mb-2 text-lg font-semibold text-amber-800 dark:text-amber-300">
          Demande confirmée
        </h2>
        <p className="text-sm text-amber-700 dark:text-amber-400">
          Votre compte sera supprimé dans 30 jours. Vous pouvez annuler à tout moment depuis{' '}
          <Link href="/parametres/compte" className="underline">
            Paramètres → Compte
          </Link>
          .
        </p>
      </div>
    </SettingsShell>
  )
}
