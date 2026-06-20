import { redirect } from 'next/navigation'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import {
  getProfileSummary,
  getNotificationsSummary,
  getAppearanceSummary,
  getCalendarsSummary,
  getPrivacySummary,
} from '@/lib/parametres/summaries'
import { HubLogoutButton } from '@/components/parametres/hub-logout-button'
import { HubSettingsRow } from '@/components/parametres/hub-settings-row'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Paramètres',
  robots: 'noindex',
}

export default async function ParametresPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/connexion?next=/parametres')

  const [profileSummary, notifSummary, appearanceSummary, calendarsSummary, privacySummary] =
    await Promise.all([
      getProfileSummary(user.id),
      getNotificationsSummary(user.id),
      getAppearanceSummary(user.id),
      getCalendarsSummary(user.id),
      getPrivacySummary(user.id),
    ])

  /* ─── Badge labels matching canvas ─── */
  const profileBadge =
    profileSummary.bioLength > 0 && profileSummary.hasPhoto ? 'Complet ✓' : 'À compléter'
  const notifBadge = notifSummary.pushEnabled ? 'Push activé' : 'Désactivé'
  const themeLabel =
    appearanceSummary.theme === 'auto'
      ? 'Auto'
      : appearanceSummary.theme === 'dark'
        ? 'Sombre'
        : 'Clair'
  const appearanceBadge = `${themeLabel} · ${String(appearanceSummary.textSize)}px`
  const calendarsBadge =
    calendarsSummary.subscribedCount === 0
      ? 'Aucun'
      : `${String(calendarsSummary.subscribedCount)} token${calendarsSummary.subscribedCount > 1 ? 's' : ''}`
  const visMap: Record<string, string> = {
    public: 'Public',
    private: 'Privé',
    paroisse: 'Paroisse',
    verified: 'Vérifiés',
  }
  const privacyBadge = visMap[privacySummary.profileVisibility] ?? 'Paroisse'

  const isVerified = user.verifie === true
  const verificationBadge = isVerified ? '✓ Vérifiée' : 'Non vérifiée'

  /* ─── Paroisse info ─── */
  const paroisseNom = profileSummary.paroisseNom ?? 'Aucune'
  const PAROISSE_COLOR_MAP: Record<string, string> = {
    Bethléem: 'var(--p-bethleem)',
    'Notre-Dame des Enfants': 'var(--p-nde)',
    Caissargues: 'var(--p-caissargues)',
    'Saint-Pierre': 'var(--p-stpierre)',
    'Saint-Césaire': 'var(--p-stcesaire)',
  }
  const paroisseCouleur = PAROISSE_COLOR_MAP[paroisseNom] ?? 'var(--c-secondary)'

  /* ─── Avatar initials ─── */
  const initials = user.nom
    .split(' ')
    .map((w: string) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <main
      role="main"
      style={{ paddingBottom: 90, maxWidth: 600, marginInline: 'auto' }}
      aria-label="Paramètres"
    >
      <h1 className="sr-only">Paramètres</h1>
      {/* ── User card ── */}
      <div style={{ padding: '6px 16px 0' }}>
        <div className="card" style={{ padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {/* Avatar 56 */}
            <div
              aria-hidden="true"
              style={{
                width: 56,
                height: 56,
                borderRadius: '50%',
                background: paroisseCouleur,
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 56 * 0.38,
                fontWeight: 600,
                letterSpacing: 0.4,
                flexShrink: 0,
                overflow: 'hidden',
              }}
            >
              {initials}
            </div>

            {/* Name + email + badges */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 16, fontWeight: 600 }}>{user.nom}</div>
              <div style={{ fontSize: 12, color: 'var(--c-text-muted)' }}>{user.email}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 5 }}>
                {isVerified ? (
                  <span
                    className="badge"
                    style={{
                      background: 'var(--c-secondary)',
                      color: '#fff',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 3,
                    }}
                  >
                    <svg
                      width={11}
                      height={11}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.6}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="m12 3 2.4 1.8 3 .2.2 3L19.4 10 17.6 12.4l.2 3-3 .2L12 17.4 9.6 15.6l-3-.2-.2-3L4.6 10l1.8-2.4-.2-3 3-.2z" />
                      <path d="m8.5 12 2.5 2.5 4.5-5" />
                    </svg>{' '}
                    Vérifiée
                  </span>
                ) : null}
                <span
                  className="pill"
                  style={{
                    fontSize: 10.5,
                    padding: '2px 8px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <span
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      background: paroisseCouleur,
                      flexShrink: 0,
                    }}
                  />
                  {paroisseNom}
                </span>
              </div>
            </div>
          </div>

          {/* Logout */}
          <HubLogoutButton />
        </div>
      </div>

      {/* ── Préférences ── */}
      <div className="micro" style={{ color: 'var(--c-text-muted)', padding: '20px 16px 8px' }}>
        Préférences
      </div>
      <div style={{ padding: '0 16px' }}>
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <HubSettingsRow
            href="/parametres/profil"
            iconName="user"
            iconColor="var(--p-bethleem)"
            label="Profil"
            badge={profileBadge}
          />
          <HubSettingsRow
            href="/parametres/notifications"
            iconName="bell"
            iconColor="var(--p-nde)"
            label="Notifications"
            badge={notifBadge}
          />
          <HubSettingsRow
            href="/parametres/apparence"
            iconName="palette"
            iconColor="var(--p-caissargues)"
            label="Apparence"
            badge={appearanceBadge}
          />
          <HubSettingsRow
            href="/parametres/calendriers"
            iconName="calendar"
            iconColor="var(--p-stcesaire)"
            label="Calendriers"
            badge={calendarsBadge}
          />
          <HubSettingsRow
            href="/parametres/confidentialite"
            iconName="shield"
            iconColor="var(--p-stpierre)"
            label="Confidentialité"
            badge={privacyBadge}
            last
          />
        </div>
      </div>

      {/* ── Compte ── */}
      <div className="micro" style={{ color: 'var(--c-text-muted)', padding: '20px 16px 8px' }}>
        Compte
      </div>
      <div style={{ padding: '0 16px' }}>
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <HubSettingsRow
            href="/parametres/verification"
            iconName="verified"
            iconColor="var(--c-secondary)"
            label="Vérification"
            badge={verificationBadge}
          />
          <HubSettingsRow
            href="/parametres/compte"
            iconName="briefcase"
            iconColor="var(--c-text-muted)"
            label="Compte & données"
            badge="Actif"
            last
          />
        </div>
      </div>

      {/* ── Aide ── */}
      <div className="micro" style={{ color: 'var(--c-text-muted)', padding: '20px 16px 8px' }}>
        Aide
      </div>
      <div style={{ padding: '0 16px 24px' }}>
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <HubSettingsRow
            href="/a-propos"
            iconName="info"
            iconColor="var(--c-secondary)"
            label="À propos"
          />
          <HubSettingsRow
            href="mailto:contact@nimes-sud-ouest.catholique.fr"
            iconName="chatBubble"
            iconColor="var(--c-secondary)"
            label="Contacter le support"
          />
          <HubSettingsRow
            href="/legal"
            iconName="book"
            iconColor="var(--c-secondary)"
            label="Mentions légales & CGU"
            last
          />
        </div>

        <div
          style={{
            textAlign: 'center',
            fontSize: 11,
            color: 'var(--c-text-faint)',
            marginTop: 16,
            fontFamily: 'var(--ff-mono)',
          }}
        >
          v0.0.1 · nimes-sud.catholique.fr
        </div>
      </div>
    </main>
  )
}
