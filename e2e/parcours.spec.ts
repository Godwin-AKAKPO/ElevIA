import { expect, test, type Page } from '@playwright/test'
import { confirme, creer, ilYA, noter } from './commun'

async function animal(page: Page, nom: string, sexe: 'Femelle' | 'Mâle') {
  await noter(page, 'Animal')
  const d = page.getByRole('dialog')
  await d.getByLabel('Nom ou numéro').fill(nom)
  await d.getByText(sexe, { exact: true }).click()
  await d.getByLabel('Date de naissance').fill(ilYA(400))
  await d.getByLabel("Dans l'élevage depuis").fill(ilYA(200))
  await d.getByRole('button', { name: "Ajouter l'animal" }).click()
  await confirme(page, new RegExp(nom))
  await expect(d).toHaveCount(0)
}

test('de la première femelle au lot sevré, sans internet', async ({ page, context }) => {
  await creer(page)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await context.setOffline(true)
  await page.reload()
  await animal(page, 'Lila', 'Femelle')
  await animal(page, 'Max', 'Mâle')
  const d = page.getByRole('dialog')

  await noter(page, 'Saillie')
  await d.getByLabel('Date de la saillie').fill(ilYA(70))
  await d.getByRole('button', { name: 'Enregistrer la saillie' }).click()
  await expect(d).toHaveCount(0)

  await page.getByRole('button', { name: /^Noter : Palper, Lila/ }).click()
  await d.getByLabel('Date', { exact: true }).fill(ilYA(56))
  await d.getByRole('button', { name: 'Enregistrer le résultat' }).click()
  await confirme(page, 'Lila est gestante')
  await expect(d).toHaveCount(0)

  await page.getByRole('button', { name: /^Noter : Mise bas prévue/ }).click()
  await d.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(d.getByText('Indiquez le nombre de petits vivants, même 0.')).toBeVisible()
  await d.getByLabel('Date de la mise bas').fill(ilYA(38))
  await d.getByRole('textbox', { name: 'Petits vivants' }).fill('8')
  await d.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(d).toHaveCount(0)

  await page.getByRole('button', { name: /^Noter : Sevrer la portée/ }).click()
  await d.getByRole('button', { name: 'Petits sevrés : moins' }).click()
  await expect(d.getByText('1 petit manquant')).toBeVisible()
  await d.getByRole('button', { name: 'Enregistrer le sevrage' }).click()
  await expect(d).toHaveCount(0)

  await page.getByRole('link', { name: 'Animaux' }).click()
  await page.getByRole('link', { name: /Lot Lila/ }).click()
  await expect(page.getByRole('heading', { name: 'Lot Lila' })).toBeVisible()
  await expect(page.locator('main')).toContainText('7 lapins')
  await page.reload()
  await expect(page.locator('main')).toContainText('7 lapins')
})

test('terminer une tâche, puis annuler', async ({ page }) => {
  await creer(page, true)
  const nid = page.getByRole('button', { name: 'Terminer : Poser la boîte à nid, Caramel' })
  await nid.click()
  await expect(nid).toHaveCount(0)
  await page.getByRole('status').getByRole('button', { name: 'Annuler' }).click()
  await expect(nid).toBeVisible()
})

test('le bouton retour ferme le panneau et la saisie est retrouvée', async ({ page }) => {
  await creer(page)
  await noter(page, 'Animal')
  const d = page.getByRole('dialog')
  await d.getByLabel('Nom ou numéro').fill('Brouillon')
  await page.goBack()
  await expect(d).toHaveCount(0)
  await noter(page, 'Animal')
  await expect(d.getByLabel('Nom ou numéro')).toHaveValue('Brouillon')
  await page.keyboard.press('Escape')
  await expect(d).toHaveCount(0)
})

test('avertit pour une femelle gestante ou des animaux apparentés', async ({ page }) => {
  await creer(page, true)
  await noter(page, 'Saillie')
  const d = page.getByRole('dialog')
  await d.getByLabel('Femelle').selectOption({ label: 'Caramel' })
  await expect(d.getByText(/déjà notée gestante/)).toBeVisible()
  await d.getByLabel('Femelle').selectOption({ label: 'Praline' })
  await d.getByLabel('Mâle').selectOption({ label: 'Titan' })
  await expect(d.getByText(/parent et enfant/)).toBeVisible()
  await expect(d.getByText(/moins de 5 mois/)).toBeVisible()
})

test('sauvegarder, tout effacer, restaurer', async ({ page }) => {
  await creer(page, true)
  await page.goto('/plus/sauvegarde')
  const attente = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Créer une sauvegarde' }).click()
  const fichier = await (await attente).path()
  await page.getByRole('button', { name: 'Effacer mon élevage' }).click()
  await page.getByRole('button', { name: 'Tout effacer définitivement' }).click()
  await page.getByRole('button', { name: 'Lapins' }).click()
  await page.getByRole('button', { name: "J'ai déjà une sauvegarde" }).click()
  await page.getByLabel('Fichier de sauvegarde').setInputFiles(fichier)
  await page.getByRole('button', { name: 'Utiliser cette sauvegarde' }).click()
  await expect(page.getByRole('navigation')).toBeVisible()
  await expect(page.getByText('Ma ferme')).toBeVisible()
  await page.goto('/animaux')
  await expect(page.getByRole('link', { name: /Caramel/ })).toHaveCount(2)
})

test('gestion : stock, soin avec délai, tâche répétée, réglage', async ({ page }) => {
  await creer(page, true)
  const d = page.getByRole('dialog')
  await page.goto('/plus/alimentation')
  await page.getByRole('button', { name: 'Mettre à jour' }).first().click()
  await d.getByText('Un comptage').click()
  await d.getByLabel('Quantité restante').fill('100,5')
  await d.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.getByText(/Environ 100,5 kg/)).toBeVisible()
  await page.goto('/plus/sante')
  await page.getByRole('button', { name: 'Noter un soin' }).click()
  await d.getByLabel('Nom').fill('Essai')
  await d.getByLabel('Pour qui ?').selectOption({ label: 'Titan' })
  await d.getByLabel("Délai d'attente avant consommation").fill('10')
  await d.getByRole('button', { name: 'Enregistrer le soin' }).click()
  await expect(page.getByText(/Titan : pas de viande avant/)).toBeVisible()
  await page.goto('/plus/hygiene')
  await page.getByRole('button', { name: /Terminer : Nettoyer les cages/ }).click()
  await confirme(page, 'Tâche terminée')
  await expect(page.locator('main')).toContainText('Dans 7 jours'.toLowerCase())
  await page.goto('/plus/reglages')
  await page.getByLabel('Mise bas', { exact: false }).first().fill('32')
  await page.keyboard.press('Enter')
  await confirme(page, /dates recalculées/)
})

test('le panneau se ferme en le glissant vers le bas', async ({ page }) => {
  await creer(page)
  await page.getByRole('button', { name: 'Ajouter', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Que voulez-vous noter ?' })).toBeVisible()
  await page.waitForTimeout(600)
  const croix = (await page.getByRole('button', { name: 'Fermer' }).boundingBox())!
  await page.mouse.move(150, croix.y + 20)
  await page.mouse.down()
  await page.mouse.move(150, croix.y + 220, { steps: 8 })
  await page.mouse.up()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('500 animaux : la liste reste rapide', async ({ page }) => {
  await creer(page, true)
  await page.evaluate(() => new Promise<void>((ok, ko) => {
    const o = indexedDB.open('elevage')
    o.onsuccess = () => {
      const t = o.result.transaction(['animaux', 'cycles'], 'readwrite')
      const base = { createdAt: 1, updatedAt: 1, deletedAt: null }
      for (let i = 0; i < 500; i++) {
        t.objectStore('animaux').put({ ...base, id: `n${i}`, nom: `N-${i}`, sexe: 'F', race: '', robe: 'gris', arrivee: '2025-01-01', statut: 'actif' })
        t.objectStore('cycles').put({ ...base, id: `c${i}`, femelleId: `n${i}`, saillie: '2026-12-20' })
      }
      t.oncomplete = () => { o.result.close(); ok() }
      t.onerror = () => ko(t.error)
    }
  }))
  await page.goto('/')
  await expect(page.getByRole('navigation')).toBeVisible()
  const debut = Date.now()
  await page.getByRole('link', { name: 'Animaux' }).click()
  await expect(page.getByRole('link', { name: /^Caramel/ })).toBeVisible()
  const duree = Date.now() - debut
  console.log(`liste de 500 : ${duree} ms`)
  expect(duree).toBeLessThan(1000)
  // La suite s'affiche en descendant, et la recherche couvre tout.
  await page.mouse.wheel(0, 20_000)
  await expect.poll(() => page.locator('main a[href^="/animaux/"]').count()).toBeGreaterThan(60)
  await page.getByRole('searchbox').fill('n-499')
  await expect(page.getByRole('link', { name: /^N-499/ })).toBeVisible()
})

test('grand écran : captures', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await creer(page, true)
  await page.waitForTimeout(400)
  await page.screenshot({ path: 'captures/large-accueil.png' })
})
