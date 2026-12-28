import { expect, type Page } from '@playwright/test'

export async function creer(page: Page, exemple = false) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Lapins' }).click()
  await page.getByRole('button', { name: exemple ? 'Essayer avec un exemple' : 'Créer mon élevage' }).click()
  await expect(page.getByRole('navigation')).toBeVisible()
}
export const ilYA = (jours: number) => {
  const d = new Date(); d.setDate(d.getDate() - jours)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export async function noter(page: Page, quoi: string) {
  await page.getByRole('button', { name: 'Ajouter', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: quoi, exact: true }).click()
}
export const confirme = (page: Page, texte: string | RegExp) => expect(page.getByRole('status').getByText(texte)).toBeVisible()
