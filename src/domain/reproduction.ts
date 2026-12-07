import type { Cycle } from '../data/schema'
import { ajouterJours, joursEntre, type JourISO } from './dates'
import { lapin } from './species/lapin'

export type TypeEcheance = 'palpation' | 'pose-nid' | 'mise-bas' | 'retrait-nid' | 'saillie' | 'sevrage'
export interface Echeance { type: TypeEcheance; date: JourISO }
export type EtapesCycle = Pick<Cycle, 'saillie' | 'palpation' | 'nidPoseLe' | 'miseBas' | 'nidRetireLe' | 'sevrage' | 'echecLe'>

/** Fin d'une gestation sans naissance : palpation négative ou absence de mise bas. */
export const finSansNaissance = (c: EtapesCycle): JourISO | undefined =>
  c.echecLe ?? (c.palpation && !c.palpation.positive ? c.palpation.date : undefined)

/** Gestation supposée ce jour-là : dès la saillie, jusqu'à la mise bas ou l'échec. */
export function gestationEnCours(c: EtapesCycle, jour: JourISO): boolean {
  const fin = c.miseBas?.date ?? finSansNaissance(c)
  return c.saillie <= jour && (!fin || fin > jour)
}

/**
 * Échéances restantes d'un cycle. La date réelle de mise bas remplace la date prévue.
 * `porteeVivante` à faux (tous les petits perdus) retire le nid et le sevrage.
 */
export function echeancesDuCycle(c: EtapesCycle, p = lapin, porteeVivante = (c.miseBas?.vivants ?? 0) > 0): Echeance[] {
  if (c.miseBas) {
    const depuis = (n: number) => ajouterJours(c.miseBas!.date, n)
    const suite: Echeance[] = [{ type: 'saillie', date: depuis(p.saillieApresMiseBas) }]
    if (porteeVivante && !c.sevrage) {
      if (!c.nidRetireLe) suite.push({ type: 'retrait-nid', date: depuis(p.retraitNidApresMiseBas) })
      suite.push({ type: 'sevrage', date: depuis(p.sevrageApresMiseBas) })
    }
    return suite
  }
  const echec = finSansNaissance(c)
  if (echec) return [{ type: 'saillie', date: echec }]

  const depuis = (n: number) => ajouterJours(c.saillie, n)
  const suite: Echeance[] = []
  if (!c.palpation) suite.push({ type: 'palpation', date: depuis(p.palpationApresSaillie) })
  if (!c.nidPoseLe) suite.push({ type: 'pose-nid', date: depuis(p.boiteANidApresSaillie) })
  suite.push({ type: 'mise-bas', date: depuis(p.miseBasApresSaillie) })
  return suite
}

export interface Gestation { jour: number; duree: number; avancement: number; miseBasPrevue: JourISO; auPlusTot: JourISO; auPlusTard: JourISO }

export function gestation(saillie: JourISO, aujourdhui: JourISO, p = lapin): Gestation {
  const jour = Math.max(0, joursEntre(saillie, aujourdhui))
  const miseBasPrevue = ajouterJours(saillie, p.miseBasApresSaillie)
  return {
    jour, miseBasPrevue, duree: p.miseBasApresSaillie, avancement: Math.min(1, jour / p.miseBasApresSaillie),
    auPlusTot: ajouterJours(miseBasPrevue, -p.toleranceMiseBas), auPlusTard: ajouterJours(miseBasPrevue, p.toleranceMiseBas),
  }
}
