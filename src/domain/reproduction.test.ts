import { describe, expect, it } from 'vitest'
import { age, ajouterJours, ajouterMois, dateRelative, joursEntre } from './dates'
import { echeancesDuCycle, gestation, gestationEnCours, type EtapesCycle } from './reproduction'

const dates = (c: EtapesCycle) => Object.fromEntries(echeancesDuCycle(c).map((e) => [e.type, e.date]))

describe('dates', () => {
  it("passe les fins de mois, d'année et les 29 février", () => {
    expect(ajouterJours('2026-01-31', 1)).toBe('2026-02-01')
    expect(ajouterJours('2026-12-31', 1)).toBe('2027-01-01')
    expect(ajouterJours('2028-02-28', 1)).toBe('2028-02-29')
    expect(ajouterJours('2027-02-28', 1)).toBe('2027-03-01')
    expect(ajouterMois('2026-08-31', 6)).toBe('2027-02-28')
    expect(joursEntre('2026-12-25', '2027-01-05')).toBe(11)
  })
  it('parle simplement', () => {
    expect(dateRelative('2026-05-10', '2026-05-10')).toBe("Aujourd'hui")
    expect(dateRelative('2026-05-11', '2026-05-10')).toBe('Demain')
    expect(dateRelative('2026-05-09', '2026-05-10')).toBe('En retard de 1 jour')
    expect(age('2026-01-01', '2026-02-20')).toBe('50 jours')
    expect(age('2024-01-01', '2026-04-02')).toBe('2 ans et 3 mois')
  })
})

describe('échéances du cycle', () => {
  it("part de la saillie et passe le changement d'année", () => {
    expect(dates({ saillie: '2026-12-10' })).toEqual({ palpation: '2026-12-24', 'pose-nid': '2027-01-07', 'mise-bas': '2027-01-10' })
  })
  it('traverse un 29 février', () => {
    expect(dates({ saillie: '2028-02-10' })['mise-bas']).toBe('2028-03-12')
    expect(dates({ saillie: '2027-02-10' })['mise-bas']).toBe('2027-03-13')
  })
  it('retire les étapes déjà faites', () => {
    expect(dates({ saillie: '2026-03-01', palpation: { date: '2026-03-15', positive: true }, nidPoseLe: '2026-03-28' })).toEqual({ 'mise-bas': '2026-04-01' })
  })
  it('annule la gestation si la palpation est négative', () => {
    const c = { saillie: '2026-03-01', palpation: { date: '2026-03-15', positive: false } }
    expect(dates(c)).toEqual({ saillie: '2026-03-15' })
    expect(gestationEnCours(c, '2026-03-14')).toBe(true)
    expect(gestationEnCours(c, '2026-03-15')).toBe(false)
  })
  it.each([['en avance', '2026-03-30', '2026-05-04'], ['en retard', '2026-04-03', '2026-05-08']])('suit la mise bas réelle, %s', (_, date, sevrage) => {
    const d = dates({ saillie: '2026-03-01', miseBas: { date, vivants: 7, morts: 0 } })
    expect(d.sevrage).toBe(sevrage)
    expect(d['mise-bas']).toBeUndefined()
  })
  it("ne propose pas de sevrage sans petit vivant", () => {
    expect(dates({ saillie: '2026-03-01', miseBas: { date: '2026-04-01', vivants: 0, morts: 6 } })).toEqual({ saillie: '2026-04-12' })
  })
  it('avance de 0 à 1 sans déborder', () => {
    expect(gestation('2026-03-01', '2026-03-01').avancement).toBe(0)
    expect(gestation('2026-03-01', '2026-04-03')).toMatchObject({ jour: 33, avancement: 1, auPlusTard: '2026-04-03' })
  })
})
