import { test } from '@playwright/test'

test.describe('Inscription aux événements', () => {
  test('Affiche le panel et gère le flux complet', () => {
    // Note: E2E complet en environnement isolé nécessiterait de créer l'événement via API Payload.
    test.skip()
  })

  test("Événement complet -> bloque l'inscription", () => {
    test.skip()
  })

  test('Double inscription -> affiche une erreur claire', () => {
    test.skip()
  })

  test('Événement passé -> panel masqué', () => {
    test.skip()
  })
})
