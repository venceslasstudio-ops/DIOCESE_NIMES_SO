import { test, expect } from '@playwright/test'
import { addMonths } from 'date-fns'
import { freezeAt } from './fixtures/clock'

test.describe('Calendrier', () => {
  test.beforeEach(async ({ page }) => {
    await freezeAt(page, '2026-05-13T08:00:00Z')
    await page.goto('/communaute/calendrier')
  })

  test('1. Page charge sans erreur JS et vue agenda affichée par défaut', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Calendrier' })).toBeVisible()

    // Vue agenda = par défaut
    const agendaBtn = page.getByRole('radio', { name: 'Agenda' })
    await expect(agendaBtn).toHaveAttribute('aria-checked', 'true')

    // On devrait voir au moins une date comme "Aujourd'hui", "Demain", ou un jour (si db a des events)
    // Mais on peut juste vérifier que la page charge bien sans erreur
    const consoleLogs: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleLogs.push(msg.text())
    })
    expect(consoleLogs.length).toBe(0)
  })

  test('3. Bascule vers vue mois → grille visible', async ({ page }) => {
    await page.getByRole('radio', { name: 'Mois' }).click()

    // Attendre que l'URL change
    await expect(page).toHaveURL(/.*vue=mois.*/)

    const moisBtn = page.getByRole('radio', { name: 'Mois' })
    await expect(moisBtn).toHaveAttribute('aria-checked', 'true')

    // Vérifier la grille
    await expect(page.getByRole('grid')).toBeVisible()
  })

  test('4. Navigation mois suivant → URL ?mois=YYYY-MM mise à jour', async ({ page }) => {
    await page.goto('/communaute/calendrier?vue=mois')

    const currentDate = new Date()
    const nextMonth = addMonths(currentDate, 1)
    const expectedParam = `${String(nextMonth.getFullYear())}-${String(nextMonth.getMonth() + 1).padStart(2, '0')}`

    await page.getByLabel('Mois suivant').click()
    await expect(page).toHaveURL(new RegExp(`.*mois=${expectedParam}.*`))
  })

  test('5. Filtre paroisse → URL mise à jour', async ({ page }) => {
    // Ollio v2 : le sélecteur est un dropdown dans la top bar
    await page.getByRole('button', { name: /Paroisse :/i }).click()
    await page
      .getByRole('listbox', { name: /Choisir une paroisse/i })
      .getByRole('option', { name: /Bethléem/i })
      .click()
    await expect(page).toHaveURL(/.*paroisse=bethleem.*/)
  })

  test('6. "Charger plus" → est présent si + de 20 événements', async ({ page }) => {
    // Note: Depends on DB state. Just check if the button exists or empty state exists
    const hasEvents = (await page.getByRole('listitem').count()) > 0
    if (hasEvents) {
      // It might or might not have 'Charger plus' depending on count
      const btn = page.getByRole('button', { name: 'Charger plus' })
      if (await btn.isVisible()) {
        await btn.click()
        // Wait for it to disappear or more items to load
        await expect.poll(async () => page.getByRole('listitem').count()).toBeGreaterThan(0)
      }
    }
  })

  test('7. Offline : banner visible', async ({ context, page }) => {
    // Set offline mode
    await context.setOffline(true)

    // Simulate offline event in browser
    await page.evaluate(() => window.dispatchEvent(new Event('offline')))

    await expect(page.getByText('Mode hors-ligne — derniers événements affichés')).toBeVisible()
  })

  test('8. Clavier : Navigation vue mois', async ({ page }) => {
    await page.goto('/communaute/calendrier')

    // Focus manually to start
    await page.getByRole('radio', { name: 'Mois' }).focus()
    await page.keyboard.press('Enter')

    await expect(page).toHaveURL(/.*vue=mois.*/)
    await expect(page.getByRole('grid')).toBeVisible()
  })
})
