import type { Elevage } from '../../domain/elevage'

export const datePassee = (d: string, aujourdhui: string) => (!d ? 'Choisissez une date.' : d > aujourdhui ? "Cette date n'est pas encore arrivée." : null)
export const AUCUN = ['', 'Non précisé'] as const
export const ou = (v: string) => v || undefined

export const optionsLogement = (e: Elevage) => [AUCUN, ...e.etat.logements.map((l) => [l.id, l.nom] as const)]
/** Une cible s'écrit « animal:id », « lot:id », « portee:id » ou « tous: ». */
export const optionsCible = (e: Elevage) => [
  ...e.etat.lots.filter((l) => e.effectifLot(l) > 0).map((l) => [`lot:${l.id}`, `${l.nom} (${e.effectifLot(l)})`] as const),
  ...e.actifs.map((a) => [`animal:${a.id}`, a.nom] as const),
]
export const separer = (v: string) => { const i = v.indexOf(':'); return { type: v.slice(0, i), id: v.slice(i + 1) } }
