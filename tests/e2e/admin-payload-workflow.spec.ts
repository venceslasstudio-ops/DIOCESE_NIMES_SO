import { test, expect } from '@playwright/test'
import { loginAsRole } from './fixtures/auth'

test.describe('admin payload workflow @critical @auth', () => {
  test('super admin login et accede au dashboard', async ({ page }) => {
    await loginAsRole(page, 'super-admin')
    await page.goto('/admin')
    await expect(page.getByRole('heading', { name: /dashboard|admin/i })).toBeVisible()
  })

  test('contributeur peut creer annonce en draft', async ({ page }) => {
    await loginAsRole(page, 'contributeur')
    await page.goto('/admin/collections/annonces/create')
    await page.getByLabel(/titre/i).fill('Test Draft')
    await page.getByRole('button', { name: /save draft|enregistrer brouillon/i }).click()
    await expect(page.getByText(/draft|brouillon|saved/i)).toBeVisible()
  })

  test('workflow draft to publish', async ({ page }) => {
    await loginAsRole(page, 'contributeur')
    await page.goto('/admin/collections/annonces')
    await page.getByRole('link', { name: /create|nouveau/i }).click()
    await page.getByLabel(/titre/i).fill('Test Publish Workflow')
    await page.getByRole('button', { name: /save draft|brouillon/i }).click()
    await expect(page.getByText(/draft|brouillon/i)).toBeVisible()
    await page.getByRole('button', { name: /publish|publier/i }).click()
    await expect(page.getByText(/published|publié/i)).toBeVisible()
  })
})
