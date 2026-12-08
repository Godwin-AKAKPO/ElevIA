import type { Animal, Categorie, Cycle, Etat, Logement, Lot, Reglages, Soin } from '../data/schema'
import { ajouterJours, ajouterMois, joursEntre, type JourISO } from './dates'
import { densite, joursDeStock, somme, taux } from './indicateurs'
import { echeancesDuCycle, finSansNaissance, gestationEnCours, type TypeEcheance } from './reproduction'
import { lapin, STADES, type ParametresLapin, type Stade } from './species/lapin'

export type Statut = 'gestante' | 'a-confirmer' | 'allaitante' | 'repos' | 'jeune' | 'sorti'

export interface TacheAgenda {
  /** Stable d'un calcul à l'autre : sert à retrouver un report. */
  cle: string
  type: TypeEcheance | 'soin' | 'manuelle' | 'fin-vide'
  categorie: Categorie
  titre: string
  sujet: string
  date: JourISO
  lien?: string
  sourceId: string
  animalId?: string
  /** Une suggestion n'est jamais « en retard ». */
  conseil?: boolean
}

export interface Conseil { id: string; urgent: boolean; constat: string; action: string; lien: string }

const TITRES: Record<TypeEcheance, string> = {
  palpation: 'Palper', 'pose-nid': 'Poser la boîte à nid', 'mise-bas': 'Mise bas prévue',
  'retrait-nid': 'Retirer la boîte à nid', saillie: 'Saillie conseillée', sevrage: 'Sevrer la portée',
}

function grouper<T>(liste: T[], cle: (x: T) => string): Map<string, T[]> {
  const m = new Map<string, T[]>()
  for (const x of liste) {
    const l = m.get(cle(x))
    if (l) l.push(x)
    else m.set(cle(x), [x])
  }
  return m
}

/** Tout ce que l'application déduit des saisies, pour un jour donné. Aucune écriture ici. */
export function creerElevage(etat: Etat, aujourdhui: JourISO) {
  const reglages = etat.reglages[0] as Reglages | undefined
  const p: ParametresLapin = { ...lapin, ...reglages?.parametres }
  const animaux = new Map(etat.animaux.map((a) => [a.id, a]))
  const cyclesParFemelle = grouper([...etat.cycles].sort((a, b) => b.saillie.localeCompare(a.saillie)), (c) => c.femelleId)
  const pertesParCible = grouper(etat.pertes, (x) => x.cible.id)
  const actifs = etat.animaux.filter((a) => a.statut === 'actif')

  const nomAnimal = (id?: string) => (id && animaux.get(id)?.nom) || 'Inconnu'
  const cyclesDe = (id: string): Cycle[] => cyclesParFemelle.get(id) ?? []
  const pertes = (id: string, jour: JourISO, type?: 'mort' | 'sortie') =>
    somme((pertesParCible.get(id) ?? []).filter((x) => x.date <= jour && (!type || x.type === type)).map((x) => x.nombre))

  const petitsSousLaMere = (c: Cycle, jour = aujourdhui) =>
    !c.miseBas || c.miseBas.date > jour || (c.sevrage && c.sevrage.date <= jour) ? 0 : Math.max(0, c.miseBas.vivants - pertes(c.id, jour))
  const effectifLot = (l: Lot, jour = aujourdhui) => (l.debut > jour ? 0 : Math.max(0, l.effectif - pertes(l.id, jour)))
  const present = (a: Animal, jour: JourISO) => a.arrivee <= jour && (!a.sortieLe || a.sortieLe > jour)
  const enAge = (a: Animal, jour = aujourdhui) =>
    !a.naissance || ajouterMois(a.naissance, a.sexe === 'F' ? p.premiereSaillieFemelle : p.premiereSaillieMale) <= jour

  function statuts(a: Animal): Statut[] {
    if (a.statut !== 'actif') return ['sorti']
    const s: Statut[] = []
    const enCours = cyclesDe(a.id).find((c) => gestationEnCours(c, aujourdhui))
    if (enCours) s.push(enCours.palpation?.positive ? 'gestante' : 'a-confirmer')
    if (cyclesDe(a.id).some((c) => petitsSousLaMere(c) > 0)) s.push('allaitante')
    if (s.length) return s
    return [enAge(a) ? 'repos' : 'jeune']
  }

  // --- Alimentation
  const ration = (s: Stade) => reglages?.rations[s] ?? { alimentId: STADES[s].aliment, grammes: STADES[s].grammes }
  function stadeAnimal(a: Animal, jour: JourISO): Stade {
    const cycles = cyclesDe(a.id)
    if (cycles.some((c) => petitsSousLaMere(c, jour) > 0)) return 'allaitante'
    return cycles.some((c) => gestationEnCours(c, jour)) ? 'gestante' : 'repos'
  }
  function stadeLot(l: Lot, jour = aujourdhui): Stade {
    const jours = joursEntre(l.naissance, jour)
    return jours >= p.debutFinition ? 'finition' : jours >= p.debutCroissance ? 'croissance' : 'demarrage'
  }
  function effectifParStade(jour = aujourdhui): Record<Stade, number> {
    const n: Record<Stade, number> = { repos: 0, gestante: 0, allaitante: 0, demarrage: 0, croissance: 0, finition: 0 }
    for (const a of etat.animaux) if (present(a, jour)) n[stadeAnimal(a, jour)]++
    for (const l of etat.lots) n[stadeLot(l, jour)] += effectifLot(l, jour)
    return n
  }
  function rationKg(alimentId: string, jour = aujourdhui): number {
    const n = effectifParStade(jour)
    return somme((Object.keys(STADES) as Stade[]).map((s) => (ration(s).alimentId === alimentId ? n[s] * ration(s).grammes : 0))) / 1000
  }
  /**
   * Stock estimé avant la distribution du jour, à partir du dernier comptage (ou du premier achat).
   * Chaque jour écoulé retire la ration de ce jour-là, avec l'effectif de ce jour-là.
   */
  function stock(alimentId: string) {
    const mouvements = etat.mouvements
      .filter((m) => m.alimentId === alimentId && m.date <= aujourdhui)
      .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt)
    if (!mouvements.length) return null
    const suivants = mouvements.slice(Math.max(0, mouvements.findLastIndex((m) => m.type === 'comptage')))
    let kg = 0
    let i = 0
    for (let jour = suivants[0]!.date; ; jour = ajouterJours(jour, 1)) {
      while (i < suivants.length && suivants[i]!.date === jour) kg += suivants[i++]!.kg
      if (jour >= aujourdhui) break
      kg = Math.max(0, kg - rationKg(alimentId, jour))
    }
    const parJour = rationKg(alimentId)
    return { kg, parJour, jours: joursDeStock(kg, parJour), depuis: suivants[0]!.date }
  }

  // --- Santé
  const finAttente = (s: Soin) => (s.faitLe && s.attenteJours > 0 ? ajouterJours(s.faitLe, s.attenteJours) : null)
  /** Dernier jour d'attente avant consommation ou vente, s'il court encore. */
  function attente(type: 'animal' | 'lot', id: string): JourISO | null {
    const fins = etat.soins
      .filter((s) => s.cible.type === 'tous' || (s.cible.type === type && s.cible.id === id))
      .map(finAttente).filter((d): d is string => !!d && d > aujourdhui)
    return fins.sort().at(-1) ?? null
  }
  const nomCible = (c: { type: string; id: string }) =>
    c.type === 'tous' ? "Tout l'élevage" : c.type === 'animal' ? nomAnimal(c.id) : (etat.lots.find((l) => l.id === c.id)?.nom ?? 'Lot supprimé')

  // --- Agenda
  function agenda(): TacheAgenda[] {
    const t: TacheAgenda[] = []
    for (const c of etat.cycles) {
      const femelle = animaux.get(c.femelleId)
      const actif = femelle?.statut === 'actif'
      const dernier = cyclesDe(c.femelleId)[0] === c
      for (const e of echeancesDuCycle(c, p, petitsSousLaMere(c) > 0)) {
        // Les petits restent à sevrer même si la mère n'est plus là ; le reste s'arrête avec elle.
        if (!actif && e.type !== 'sevrage' && e.type !== 'retrait-nid') continue
        if (e.type === 'saillie' && !dernier) continue
        t.push({
          cle: `${c.id}:${e.type}`, type: e.type, categorie: 'reproduction', titre: TITRES[e.type], sujet: nomAnimal(c.femelleId),
          date: e.date, lien: `/animaux/${c.femelleId}`, sourceId: c.id, animalId: c.femelleId, conseil: e.type === 'saillie',
        })
      }
    }
    for (const a of actifs) {
      if (a.sexe === 'F' && a.naissance && !cyclesDe(a.id).length) {
        t.push({
          cle: `${a.id}:premiere`, type: 'saillie', categorie: 'reproduction', titre: 'Première saillie possible', sujet: a.nom,
          date: ajouterMois(a.naissance, p.premiereSaillieFemelle), lien: `/animaux/${a.id}`, sourceId: a.id, animalId: a.id, conseil: true,
        })
      }
    }
    for (const s of etat.soins) {
      if (s.faitLe) continue
      if (s.cible.type === 'animal' && animaux.get(s.cible.id)?.statut !== 'actif') continue
      t.push({
        cle: s.id, type: 'soin', categorie: 'sante', titre: s.type === 'vaccin' ? `Vacciner : ${s.nom}` : `Traiter : ${s.nom}`,
        sujet: nomCible(s.cible), date: s.date, lien: '/plus/sante', sourceId: s.id,
      })
    }
    for (const m of etat.taches) {
      if (m.terminee) continue
      t.push({
        cle: m.id, type: 'manuelle', categorie: m.categorie, titre: m.titre, date: m.date, sourceId: m.id,
        sujet: etat.logements.find((l) => l.id === m.logementId)?.nom ?? (m.repeteJours ? `Tous les ${m.repeteJours} jours` : 'À faire une fois'),
      })
    }
    for (const l of etat.logements) {
      if (l.vide) t.push({ cle: `${l.id}:vide`, type: 'fin-vide', categorie: 'hygiene', titre: 'Fin du vide sanitaire', sujet: l.nom, date: l.vide.fin, lien: '/plus/logement', sourceId: l.id })
    }
    const reports = new Map(etat.reports.map((r) => [r.id, r]))
    return t
      .filter((x) => !reports.get(x.cle)?.ignoree)
      .map((x) => {
        const jusquau = reports.get(x.cle)?.jusquau
        return jusquau && jusquau > x.date ? { ...x, date: jusquau } : x
      })
      .sort((a, b) => a.date.localeCompare(b.date) || Number(!!a.conseil) - Number(!!b.conseil) || a.sujet.localeCompare(b.sujet))
  }

  // --- Logement
  function occupation(l: Logement) {
    const lots = etat.lots.filter((x) => x.logementId === l.id)
    const betes = actifs.filter((a) => a.logementId === l.id)
    const max = l.type === 'engraissement' ? l.surfaceM2 * p.densiteEngraissement : l.surfaceM2 / p.surfaceParReproducteur
    return densite(betes.length + somme(lots.map((x) => effectifLot(x))), Math.floor(max + 1e-9))
  }

  // --- Performances
  const pesees = (id: string) => etat.pesees.filter((x) => x.cible.id === id).sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt)
  /** Gain moyen en grammes par jour, entre la première et la dernière pesée. */
  function croissance(id: string): number | null {
    const l = pesees(id)
    const jours = l.length > 1 ? joursEntre(l[0]!.date, l.at(-1)!.date) : 0
    return jours > 0 ? (l.at(-1)!.grammes - l[0]!.grammes) / jours : null
  }
  function performances(depuis: JourISO | null) {
    const dans = (d?: JourISO) => !!d && (!depuis || d >= depuis)
    const portees = etat.cycles.filter((c) => dans(c.miseBas?.date))
    const sevrees = etat.cycles.filter((c) => dans(c.sevrage?.date))
    const conclues = etat.cycles.filter((c) => dans(c.saillie) && (c.miseBas || c.palpation || c.echecLe))
    const lots = etat.lots.filter((l) => dans(l.debut))
    const nes = somme(portees.map((c) => c.miseBas!.vivants))
    const nesSevrees = somme(sevrees.map((c) => c.miseBas!.vivants))
    const sevres = somme(sevrees.map((c) => c.sevrage!.sevres))
    const gains = lots.map((l) => croissance(l.id)).filter((x): x is number => x !== null)
    return {
      portees: portees.length, nes, sevres,
      nesParPortee: taux(nes, portees.length),
      sevresParPortee: taux(sevres, sevrees.length),
      // Une adoption peut donner plus de sevrés que de nés : la mortalité s'arrête alors à 0.
      mortaliteAvantSevrage: taux(Math.max(0, nesSevrees - sevres), nesSevrees),
      mortaliteEngraissement: taux(somme(lots.map((l) => pertes(l.id, aujourdhui, 'mort'))), somme(lots.map((l) => l.effectif))),
      reussite: taux(conclues.filter((c) => !finSansNaissance(c)).length, conclues.length),
      sailliesConclues: conclues.length,
      croissance: taux(somme(gains), gains.length),
    }
  }
  function naissancesParMois(nombre = 6) {
    const debut = `${aujourdhui.slice(0, 7)}-01`
    return Array.from({ length: nombre }, (_, i) => {
      const mois = ajouterMois(debut, i - nombre + 1)
      const du = etat.cycles.filter((c) => c.miseBas?.date.startsWith(mois.slice(0, 7)))
      return { mois, vivants: somme(du.map((c) => c.miseBas!.vivants)), portees: du.length }
    })
  }

  // --- Parenté
  function parente(a?: Animal, b?: Animal): string | null {
    if (!a || !b) return null
    if (a.pereId === b.id || a.mereId === b.id || b.pereId === a.id || b.mereId === a.id) return 'parent et enfant'
    if (a.pereId && a.pereId === b.pereId) return a.mereId && a.mereId === b.mereId ? 'même père et même mère' : 'même père'
    return a.mereId && a.mereId === b.mereId ? 'même mère' : null
  }

  const echecsDeSuite = (id: string) => {
    const conclus = cyclesDe(id).filter((c) => c.miseBas || finSansNaissance(c))
    const i = conclus.findIndex((c) => c.miseBas)
    return i === -1 ? conclus.length : i
  }

  function conseils(): Conseil[] {
    const c: Conseil[] = []
    for (const a of etat.aliments) {
      const s = stock(a.id)
      if (s && s.jours !== null && s.jours <= 7) {
        c.push({
          id: `stock-${a.id}`, urgent: s.jours <= 3, lien: '/plus/alimentation', action: 'Pensez à en racheter.',
          constat: s.jours === 0 ? `${a.nom} : le stock est épuisé.` : `${a.nom} : il reste ${s.jours} jour${s.jours > 1 ? 's' : ''}.`,
        })
      }
    }
    for (const l of etat.logements) {
      const o = occupation(l)
      if (o.surcharge) c.push({ id: `place-${l.id}`, urgent: true, lien: '/plus/logement', constat: `${l.nom} : ${o.surcharge} lapin${o.surcharge > 1 ? 's' : ''} de trop.`, action: "Répartissez-les ou agrandissez l'espace." })
      if (l.vide && l.vide.fin > aujourdhui && o.animaux) c.push({ id: `vide-${l.id}`, urgent: true, lien: '/plus/logement', constat: `${l.nom} est en vide sanitaire mais contient des animaux.`, action: 'Sortez-les, ou terminez le vide sanitaire.' })
    }
    for (const a of actifs) {
      const n = a.sexe === 'F' ? echecsDeSuite(a.id) : 0
      if (n >= 2) c.push({ id: `echec-${a.id}`, urgent: false, lien: `/animaux/${a.id}`, constat: `${a.nom} : ${n} saillies sans résultat de suite.`, action: n >= 3 ? 'Envisagez la réforme, ou demandez un avis vétérinaire.' : 'Essayez un autre mâle et vérifiez son état.' })
    }
    for (const x of etat.cycles) {
      if (x.miseBas && petitsSousLaMere(x) > 10 && joursEntre(x.miseBas.date, aujourdhui) <= 3) {
        c.push({ id: `adoption-${x.id}`, urgent: false, lien: `/animaux/${x.femelleId}`, constat: `${nomAnimal(x.femelleId)} a ${petitsSousLaMere(x)} petits à nourrir.`, action: 'Si une autre femelle a mis bas ces jours-ci, confiez-lui quelques petits.' })
      }
    }
    for (const l of etat.lots) {
      if (!effectifLot(l)) continue
      const derniere = pesees(l.id).at(-1)?.date ?? l.debut
      if (joursEntre(derniere, aujourdhui) >= 14) c.push({ id: `pesee-${l.id}`, urgent: false, lien: `/lots/${l.id}`, constat: `${l.nom} : pas de pesée depuis ${joursEntre(derniere, aujourdhui)} jours.`, action: 'Pesez quelques lapins pour suivre leur croissance.' })
    }
    if (reglages && !reglages.exemple && etat.animaux.length + etat.lots.length > 0) {
      const d = reglages.derniereSauvegarde
      if (!d || joursEntre(d, aujourdhui) >= 14) {
        c.push({ id: 'sauvegarde', urgent: false, lien: '/plus/sauvegarde', constat: d ? `Dernière sauvegarde il y a ${joursEntre(d, aujourdhui)} jours.` : "Votre élevage n'est pas encore sauvegardé.", action: 'Enregistrez une copie, au cas où le téléphone serait perdu.' })
      }
    }
    return c.sort((a, b) => Number(b.urgent) - Number(a.urgent))
  }

  const jeunes = somme(etat.cycles.map((c) => petitsSousLaMere(c)))
  const enLots = somme(etat.lots.map((l) => effectifLot(l)))
  return {
    etat, aujourdhui, p, reglages, actifs, nomAnimal, cyclesDe, statuts, enAge, petitsSousLaMere, effectifLot, stadeLot, ration,
    effectifParStade, rationKg, stock, finAttente, attente, nomCible, agenda, occupation, pesees, croissance, performances,
    naissancesParMois, parente, conseils, pertes, echecsDeSuite,
    animal: (id?: string) => (id ? animaux.get(id) : undefined),
    totaux: { reproducteurs: actifs.length, jeunes, enLots, total: actifs.length + jeunes + enLots },
  }
}
export type Elevage = ReturnType<typeof creerElevage>
