import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { creerElevageVide, db, executer, lireEtat, remplacerTout } from '../data/db'
import { elevageExemple } from '../data/exemple'
import { creerFichier, lireFichier } from '../data/sauvegarde'
import { creerElevage } from './elevage'
import { joursDeStock, taux } from './indicateurs'

const JOUR = '2026-06-15'
const voir = async (jour = JOUR) => creerElevage(await lireEtat(), jour)
const femelle = { nom: 'Lila', sexe: 'F' as const, arrivee: '2026-01-01', race: '', robe: 'gris' as const, statut: 'actif' as const }

beforeEach(() => creerElevageVide('Test'))

describe('stock', () => {
  it('retire chaque jour la ration de ce jour-là', async () => {
    await executer(async (e) => {
      const id = await e.creer('animaux', femelle)
      await e.creer('mouvements', { alimentId: 'reproduction', date: '2026-06-05', type: 'comptage', kg: 5 })
      // Du 5 au 9 : 5 jours au repos à 130 g. Du 10 au 14 : 5 jours gestante à 170 g.
      await e.creer('cycles', { femelleId: id, saillie: '2026-06-10' })
    })
    const s = (await voir()).stock('reproduction')!
    expect(s.kg).toBeCloseTo(5 - 0.65 - 0.85)
    expect(s.parJour).toBeCloseTo(0.17)
  })
  it("repart du dernier comptage et ne descend pas sous zéro", async () => {
    await executer(async (e) => {
      await e.creer('animaux', femelle)
      await e.creer('mouvements', { alimentId: 'reproduction', date: '2026-01-10', type: 'achat', kg: 1 })
    })
    expect((await voir()).stock('reproduction')).toMatchObject({ kg: 0, jours: 0 })
    await executer((e) => e.creer('mouvements', { alimentId: 'reproduction', date: JOUR, type: 'comptage', kg: 2 }))
    expect((await voir()).stock('reproduction')).toMatchObject({ kg: 2, jours: 15 })
    expect((await voir()).stock('engraissement')).toBeNull()
  })
  it('arrondit correctement et distingue zéro de « inconnu »', () => {
    expect(joursDeStock(0.3, 0.1)).toBe(3)
    expect(joursDeStock(20, 0)).toBeNull()
    expect(taux(0, 0)).toBeNull()
  })
})

describe('agenda', () => {
  it("ne propose qu'une saillie, celle du dernier cycle, et arrête tout si la femelle sort", async () => {
    let id = ''
    await executer(async (e) => {
      id = await e.creer('animaux', femelle)
      await e.creer('cycles', { femelleId: id, saillie: '2026-04-01', miseBas: { date: '2026-05-02', vivants: 6, morts: 0 } })
      await e.creer('cycles', { femelleId: id, saillie: '2026-06-10' })
    })
    expect((await voir()).agenda().map((t) => t.type)).toEqual(['retrait-nid', 'sevrage', 'palpation', 'pose-nid', 'mise-bas'])
    await executer((e) => e.modifier('animaux', id, { statut: 'mort', sortieLe: JOUR }))
    // Les petits sont toujours là.
    expect((await voir()).agenda().map((t) => t.type)).toEqual(['retrait-nid', 'sevrage'])
  })
  it('repousse ou ignore une échéance', async () => {
    let c = ''
    await executer(async (e) => { c = await e.creer('cycles', { femelleId: await e.creer('animaux', femelle), saillie: '2026-06-01' }) })
    const annuler = await executer((e) => e.creer('reports', { id: `${c}:palpation`, jusquau: '2026-06-18', ignoree: false }))
    expect((await voir()).agenda()[0]).toMatchObject({ type: 'palpation', date: '2026-06-18' })
    await annuler()
    expect((await voir()).agenda()[0]!.date).toBe(JOUR)
    await executer((e) => e.creer('reports', { id: `${c}:palpation`, ignoree: true }))
    expect((await voir()).agenda()[0]!.type).toBe('pose-nid')
  })
})

it('calcule effectifs, densité, délai d’attente et parenté', async () => {
  await executer(async (e) => {
    const logementId = await e.creer('logements', { nom: 'Parc', type: 'engraissement', surfaceM2: 3 })
    const lot = await e.creer('lots', { nom: 'L', debut: '2026-06-01', naissance: '2026-04-27', effectif: 48, race: '', sexe: 'mixte', objectif: 'engraissement', logementId })
    await e.creer('pertes', { cible: { type: 'lot', id: lot }, type: 'mort', date: '2026-06-03', nombre: 2 })
    await e.creer('soins', { type: 'traitement', nom: 'X', cible: { type: 'lot', id: lot }, date: '2026-06-10', faitLe: '2026-06-10', attenteJours: 8 })
    await e.creer('animaux', { ...femelle, nom: 'A', pereId: 'p' })
    await e.creer('animaux', { ...femelle, nom: 'B', sexe: 'M', pereId: 'p' })
  })
  const e = await voir()
  expect(e.occupation(e.etat.logements[0]!)).toEqual({ animaux: 46, maximum: 42, surcharge: 4 })
  expect(e.attente('lot', e.etat.lots[0]!.id)).toBe('2026-06-18')
  expect((await voir('2026-06-18')).attente('lot', e.etat.lots[0]!.id)).toBeNull()
  expect(e.stadeLot(e.etat.lots[0]!)).toBe('demarrage')
  expect(e.parente(e.actifs[0], e.actifs[1])).toBe('même père')
  expect(e.performances(null).mortaliteEngraissement).toBeCloseTo(2 / 48)
  expect(e.performances(null).nesParPortee).toBeNull()
})

it('annule tout un groupe d’écritures et n’écrit rien en cas d’erreur', async () => {
  const annuler = await executer(async (e) => { await e.modifier('reglages', 'reglages', { nomElevage: 'Autre' }); await e.creer('animaux', femelle) })
  await annuler()
  const etat = await lireEtat()
  expect(etat.animaux).toHaveLength(0)
  expect(etat.reglages[0]!.nomElevage).toBe('Test')
  await expect(executer(async (e) => { await e.creer('animaux', femelle); throw new Error('panne') })).rejects.toThrow('panne')
  expect((await lireEtat()).animaux).toHaveLength(0)
})

it('sauvegarde puis restaure sans perte, et refuse un mauvais fichier', async () => {
  await remplacerTout(elevageExemple(JOUR))
  const avant = await Promise.all(db.tables.map((t) => t.toArray()))
  const texte = await creerFichier(JOUR)
  await creerElevageVide('Vide')
  await remplacerTout(lireFichier(texte).donnees)
  expect(await Promise.all(db.tables.map((t) => t.toArray()))).toEqual(avant)
  expect(() => lireFichier('bonjour')).toThrow()
  expect(() => lireFichier('{"application":"autre"}')).toThrow()
  expect(() => lireFichier(texte.replace('"saillie":"2026', '"saillie":"hier'))).toThrow()
})

it("l'exemple est cohérent", () => {
  const e = creerElevage(elevageExemple(JOUR), JOUR)
  expect(e.agenda().filter((t) => t.date <= JOUR && !t.conseil).length).toBeGreaterThan(3)
  for (const c of e.etat.cycles) if (c.sevrage) expect(c.sevrage.sevres).toBeLessThanOrEqual(c.miseBas!.vivants)
  expect(e.conseils().length).toBeGreaterThan(0)
})
