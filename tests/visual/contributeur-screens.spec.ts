import { test, expect, type Page } from '@playwright/test'

// Visual smoke test for the contributor app screens. Captures full-page
// screenshots at 360×780 (iOS prototype size) so we can eyeball pixel
// fidelity against the Claude Design HTML mocks.

const PHONE = { width: 360, height: 780 } as const

const ROUTES: { name: string; path: string }[] = [
  { name: 'dashboard-pretre', path: '/c?role=pretre' },
  { name: 'dashboard-contributeur', path: '/c?role=contributeur' },
  { name: 'dashboard-moderateur', path: '/c?role=moderateur' },
  { name: 'dashboard-analytics', path: '/c?role=super' },
  { name: 'connexion', path: '/c/connexion' },
  { name: 'annonces-list', path: '/c/annonces' },
  { name: 'annonces-create', path: '/c/annonces/nouvelle' },
  { name: 'evenements-cal', path: '/c/evenements' },
  { name: 'evenements-list', path: '/c/evenements/liste' },
  { name: 'evenements-create', path: '/c/evenements/nouveau' },
  { name: 'moderation-hub', path: '/c/moderation' },
  { name: 'moderation-signalement', path: '/c/moderation/signalements/42' },
  { name: 'moderation-verif', path: '/c/moderation/verifications/12' },
  { name: 'moderation-audit', path: '/c/moderation/audit' },
  { name: 'moderation-suspendus', path: '/c/moderation/suspendus' },
  { name: 'equipe-list', path: '/c/equipe' },
  { name: 'equipe-member', path: '/c/equipe/3' },
  { name: 'deces-create', path: '/c/vie-paroisse/nouveau' },
  { name: 'deces-view', path: '/c/vie-paroisse/1' },
  { name: 'missions-list', path: '/c/missions' },
  { name: 'missions-volontaires', path: '/c/missions/3/volontaires' },
  { name: 'profil', path: '/c/profil?role=pretre' },
  { name: 'alertes', path: '/c/alertes?role=pretre' },
  { name: 'contenu', path: '/c/contenu' },
  { name: 'publier', path: '/c/publier' },
  { name: 'publier-annonce', path: '/c/publier?type=annonce' },
  { name: 'moderation', path: '/c/moderation?role=moderateur' },
  { name: 'homelies', path: '/c/homelies' },
  { name: 'newsletter', path: '/c/newsletter' },
  { name: 'groupes', path: '/c/groupes' },
  { name: 'feuille', path: '/c/feuille' },
  { name: 'parametres', path: '/c/parametres' },
]

async function snap(page: Page, name: string) {
  // Wait for layout to settle (fonts, hydration, images)
  await page.evaluate(() => document.fonts?.ready)
  await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => undefined)
  await page.waitForTimeout(150)
  await page.screenshot({
    path: `tmp/contrib-screens/${name}.png`,
    fullPage: true,
    animations: 'disabled',
  })
}

for (const r of ROUTES) {
  test(`@contrib ${r.name}`, async ({ page }) => {
    await page.setViewportSize(PHONE)
    const res = await page.goto(r.path, { waitUntil: 'domcontentloaded' })
    expect(res?.ok(), `HTTP ${res?.status()} on ${r.path}`).toBe(true)
    await snap(page, r.name)
  })
}
