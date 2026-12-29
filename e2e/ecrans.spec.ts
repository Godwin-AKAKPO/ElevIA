import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { creer } from './commun'

/** Largeur, accessibilité et capture d'un écran. */
async function verifier(page: Page, theme: string, nom: string) {
  await page.waitForTimeout(250)
  expect.soft(await page.evaluate(() => document.documentElement.scrollWidth), `débordement ${nom}`).toBeLessThanOrEqual(360)
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect.soft(violations.map((v) => `${v.id} : ${v.nodes.slice(0, 3).map((n) => `${n.target} ${n.any[0]?.message ?? ''}`).join(' | ')}`), nom).toEqual([])
  await page.screenshot({ path: `captures/${theme}-${nom}.png`, fullPage: true })
}
const GROUPES = [['/', '/animaux', '/agenda', '/plus'], ['/plus/alimentation', '/plus/sante', '/plus/hygiene', '/plus/logement'], ['/plus/produits', '/plus/statistiques', '/plus/reglages', '/plus/sauvegarde']]

for (const theme of ['light', 'dark'] as const) {
  test.describe(`thème ${theme}`, () => {
    let erreurs: string[]
    test.beforeEach(async ({ page }) => {
      erreurs = []
      page.on('pageerror', (e) => erreurs.push(e.message))
      page.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()))
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
    })
    test.afterEach(() => expect(erreurs).toEqual([]))
    for (const groupe of GROUPES) {
      test(groupe.join(' '), async ({ page }) => {
        await creer(page, true)
        for (const e of groupe) { await page.goto(e); await expect(page.locator('main')).toBeVisible(); await verifier(page, theme, e.slice(1).replace('/', '-') || 'accueil') }
      })
    }
    test('bienvenue, fiches et panneaux', async ({ page }) => {
      await page.goto('/bienvenue')
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await verifier(page, theme, 'bienvenue')
      await creer(page, true)
      await page.goto('/animaux')
      await page.getByRole('link', { name: /^Caramel/ }).click()
      await verifier(page, theme, 'fiche-animal')
      await page.goto('/animaux')
      await page.getByRole('link', { name: /Lot Caramel/ }).click()
      await verifier(page, theme, 'fiche-lot')
      await page.getByRole('button', { name: 'Ajouter', exact: true }).click()
      await verifier(page, theme, 'panneau-menu')
      await page.getByRole('dialog').getByRole('button', { name: 'Saillie' }).click()
      await expect(page.getByRole('heading', { name: 'Noter une saillie' })).toBeVisible()
      await verifier(page, theme, 'panneau-saillie')
    })
  })
}
