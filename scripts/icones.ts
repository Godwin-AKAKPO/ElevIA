/** Génère les icônes à partir du logo retenu : npm run icones */
import { chromium } from '@playwright/test'
import { writeFileSync } from 'node:fs'
import { TRACES_LOGO } from '../src/ui/logo-traces.ts'

const traces = TRACES_LOGO.map((d) => `<path d="${d}"/>`).join('')
const svg = (echelle: number, rayon: number) => {
  const marge = (64 - 64 * echelle) / 2
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="${rayon}" fill="#0c3d2c"/><g fill="#c5f04a" transform="translate(${marge} ${marge}) scale(${echelle})">${traces}</g></svg>`
}
writeFileSync('public/favicon.svg', svg(0.72, 14))

const navigateur = await chromium.launch()
const page = await navigateur.newPage()
for (const [nom, taille, echelle, rayon] of [
  ['icone-192', 192, 0.66, 14],
  ['icone-512', 512, 0.66, 14],
  ['icone-maskable-512', 512, 0.52, 0],
  ['apple-touch-icon', 180, 0.62, 0],
] as const) {
  await page.setViewportSize({ width: taille, height: taille })
  await page.setContent(`<style>body{margin:0}svg{display:block;width:100vw}</style>${svg(echelle, rayon)}`)
  await page.screenshot({ path: `public/${nom}.png`, omitBackground: true })
}
await navigateur.close()
