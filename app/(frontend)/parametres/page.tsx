import {
  User,
  Bell,
  Palette,
  Calendar,
  Lock,
  ShieldCheck,
  BellRing,
  Smartphone,
  HelpCircle,
} from 'lucide-react'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { AccountCard } from '@/components/parametres/account-card'
import { SettingsSectionCard } from '@/components/parametres/settings-section-card'
import {
  getProfileSummary,
  getNotificationsSummary,
  getAppearanceSummary,
  getCalendarsSummary,
  getPrivacySummary,
} from '@/lib/parametres/summaries'
import type {
  ProfileSummary,
  NotificationsSummary,
  AppearanceSummary,
  CalendarsSummary,
  PrivacySummary,
} from '@/lib/parametres/types'
import type { BadgeVariant } from '@/components/parametres/state-badge'

export const metadata = {
  title: 'Paramètres',
}

/* ─── Helpers ─── */

function getProfileBadge(summary: ProfileSummary | null):
  | {
      label: string
      variant: BadgeVariant
    }
  | undefined {
  if (!summary) return undefined
  if (!summary.hasPhoto) return { label: 'Avatar manquant', variant: 'warning' }
  return { label: 'Configuré', variant: 'success' }
}

function getNotificationsBadge(summary: NotificationsSummary | null):
  | {
      label: string
      variant: BadgeVariant
    }
  | undefined {
  if (!summary) return undefined
  if (summary.pushEnabled && summary.digestEnabled)
    return { label: 'Push actif · Digest actif', variant: 'success' }
  if (summary.pushEnabled) return { label: 'Push actif', variant: 'success' }
  if (summary.activeTypes === 0) return { label: 'Tout désactivé', variant: 'neutral' }
  return { label: `${String(summary.activeTypes)} types`, variant: 'neutral' }
}

function getAppearanceBadge(summary: AppearanceSummary | null):
  | {
      label: string
      variant: BadgeVariant
    }
  | undefined {
  if (!summary) return undefined
  const themeLabel =
    summary.theme === 'auto' ? 'Auto' : summary.theme === 'dark' ? 'Sombre' : 'Clair'
  return { label: themeLabel, variant: 'neutral' }
}

function getCalendarsBadge(summary: CalendarsSummary | null):
  | {
      label: string
      variant: BadgeVariant
    }
  | undefined {
  if (!summary) return undefined
  if (summary.subscribedCount === 0) return { label: 'Aucun', variant: 'neutral' }
  return {
    label: `${String(summary.subscribedCount)} calendrier${summary.subscribedCount > 1 ? 's' : ''} ajoutés`,
    variant: 'success',
  }
}

function getPrivacyBadge(summary: PrivacySummary | null):
  | {
      label: string
      variant: BadgeVariant
    }
  | undefined {
  if (!summary) return undefined
  const vis = summary.profileVisibility
  const label =
    vis === 'public' ? 'Profil public' : vis === 'private' ? 'Profil privé' : 'Profil paroisse'
  return { label, variant: 'neutral' }
}

function getAccountBadge(summary: ProfileSummary | null):
  | {
      label: string
      variant: BadgeVariant
    }
  | undefined {
  if (!summary) return undefined
  if (summary.isVerified) return { label: 'Compte vérifié', variant: 'success' }
  return { label: 'Non vérifié', variant: 'neutral' }
}

/* ─── Page ─── */

export default async function ParametresPage() {
  const user = await getCurrentUser()

  let profileSummary: ProfileSummary | null = null
  let notifSummary: NotificationsSummary | null = null
  let appearanceSummary: AppearanceSummary | null = null
  let calendarsSummary: CalendarsSummary | null = null
  let privacySummary: PrivacySummary | null = null

  if (user) {
    ;[profileSummary, notifSummary, appearanceSummary, calendarsSummary, privacySummary] =
      await Promise.all([
        getProfileSummary(user.id),
        getNotificationsSummary(user.id),
        getAppearanceSummary(user.id),
        getCalendarsSummary(user.id),
        getPrivacySummary(user.id),
      ])
  }

  const isConnected = user !== null

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 md:py-12" role="main">
      <h1 className="font-display mb-1 text-4xl font-normal text-[var(--color-text-primary)]">
        Paramètres
      </h1>
      <p className="mb-8 text-sm text-[var(--color-text-primary)]/60">
        Personnalise ton expérience et contrôle tes données.
      </p>

      {isConnected ? (
        <AccountCard user={user} />
      ) : (
        <div className="mb-8 rounded-xl border border-[var(--color-border)]/20 bg-[var(--color-surface)]/5 p-6 text-center">
          <h2 className="font-display mb-2 text-xl font-medium text-[var(--color-text-primary)]">
            Connecte-toi pour personnaliser
          </h2>
          <p className="mb-4 text-sm text-[var(--color-text-primary)]/60">
            Accède à ton profil, tes notifications et tes préférences.
          </p>
          <a
            href="/connexion?next=/parametres"
            className="inline-block rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-[var(--color-background)]"
          >
            Se connecter
          </a>
        </div>
      )}

      <section aria-labelledby="settings-section-perso" className="mb-8">
        <h2
          id="settings-section-perso"
          className="mb-3 text-[13px] font-semibold tracking-widest text-[var(--color-text-primary)]/50 uppercase"
        >
          Personnalisation
        </h2>

        <nav aria-label="Sections des paramètres" className="space-y-2">
          <SettingsSectionCard
            href="/parametres/profil"
            icon={User}
            title="Profil"
            subtitle="Nom, paroisse, photo, bio"
            badge={getProfileBadge(profileSummary)}
            disabled={!isConnected}
            ariaLabel={`Profil — Nom, paroisse, photo, bio. ${profileSummary?.hasPhoto ? 'Configuré' : 'Avatar manquant'}`}
          />
          <SettingsSectionCard
            href="/parametres/notifications"
            icon={Bell}
            title="Notifications"
            subtitle="Push, email, in-app, heures silencieuses"
            badge={getNotificationsBadge(notifSummary)}
            disabled={!isConnected}
            ariaLabel={`Notifications — Push, email, in-app, heures silencieuses. ${notifSummary?.pushEnabled ? 'Push actif' : 'Tout désactivé'}`}
          />
          <SettingsSectionCard
            href="/parametres/apparence"
            icon={Palette}
            title="Apparence"
            subtitle="Thème, taille du texte, densité"
            badge={getAppearanceBadge(appearanceSummary)}
            disabled={!isConnected}
            ariaLabel={`Apparence — Thème, taille du texte, densité. ${appearanceSummary?.theme ?? 'Auto'}`}
          />
        </nav>
      </section>

      <section aria-labelledby="settings-section-donnees" className="mb-8">
        <h2
          id="settings-section-donnees"
          className="mb-3 text-[13px] font-semibold tracking-widest text-[var(--color-text-primary)]/50 uppercase"
        >
          Données
        </h2>

        <nav aria-label="Sections des paramètres" className="space-y-2">
          <SettingsSectionCard
            href="/parametres/calendriers"
            icon={Calendar}
            title="Calendriers à exporter"
            subtitle="Ajoute la paroisse à ton agenda iCloud / Google"
            badge={getCalendarsBadge(calendarsSummary)}
            disabled={!isConnected}
            ariaLabel={`Calendriers — Ajoute la paroisse à ton agenda. ${String(calendarsSummary?.subscribedCount ?? 0)} calendriers`}
          />
          <SettingsSectionCard
            href="/parametres/confidentialite"
            icon={Lock}
            title="Confidentialité"
            subtitle="Visibilité du profil, messagerie"
            badge={getPrivacyBadge(privacySummary)}
            disabled={!isConnected}
            ariaLabel={`Confidentialité — Visibilité du profil, messagerie. ${privacySummary?.profileVisibility ?? 'paroisse'}`}
          />
          <SettingsSectionCard
            href="/parametres/compte"
            icon={ShieldCheck}
            title="Compte & données"
            subtitle="Exporter mes données, supprimer mon compte"
            badge={getAccountBadge(profileSummary)}
            disabled={!isConnected}
            ariaLabel={`Compte et données — Exporter mes données, supprimer mon compte. ${profileSummary?.isVerified ? 'Compte vérifié' : 'Non vérifié'}`}
          />
        </nav>
      </section>

      <section aria-labelledby="settings-section-actions">
        <h2
          id="settings-section-actions"
          className="mb-3 text-[13px] font-semibold tracking-widest text-[var(--color-text-primary)]/50 uppercase"
        >
          Raccourcis
        </h2>

        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
          <a
            href="/parametres/notifications"
            className="flex items-center gap-2 rounded-lg border border-[var(--color-border)]/10 px-3 py-2 text-sm text-[var(--color-text-primary)]/70 transition-colors hover:text-[var(--color-text-primary)]"
          >
            <BellRing size={16} aria-hidden="true" />
            Activer les notifications push
          </a>
          <a
            href="/notifications"
            className="flex items-center gap-2 rounded-lg border border-[var(--color-border)]/10 px-3 py-2 text-sm text-[var(--color-text-primary)]/70 transition-colors hover:text-[var(--color-text-primary)]"
          >
            <Smartphone size={16} aria-hidden="true" />
            Voir le centre de notifications
          </a>
          <a
            href="mailto:contact@nimes-sud-ouest.catholique.fr"
            className="flex items-center gap-2 rounded-lg border border-[var(--color-border)]/10 px-3 py-2 text-sm text-[var(--color-text-primary)]/70 transition-colors hover:text-[var(--color-text-primary)]"
          >
            <HelpCircle size={16} aria-hidden="true" />
            Aide & contact
          </a>
        </div>
      </section>
    </main>
  )
}
