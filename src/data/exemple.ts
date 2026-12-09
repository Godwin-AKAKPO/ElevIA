import { ajouterJours, type JourISO } from '../domain/dates'
import { alimentsInitiaux, NOMS_TABLES, reglagesInitiaux } from './db'
import type { Animal, Cycle, Etat, NomTable, Robe, Tables } from './schema'

/** Élevage fictif complet, daté par rapport à aujourd'hui pour rester parlant. */
export function elevageExemple(aujourdhui: JourISO): Etat {
  const j = (n: number) => ajouterJours(aujourdhui, n)
  const etat = Object.fromEntries(NOMS_TABLES.map((n) => [n, []])) as unknown as Etat
  let n = 0
  const ajouter = <T extends NomTable>(table: T, ligne: Omit<Tables[T], 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'> & { id?: string }) => {
    const id = ligne.id ?? `ex-${++n}`
    ;(etat[table] as unknown[]).push({ ...ligne, id, createdAt: Date.now(), updatedAt: Date.now(), deletedAt: null })
    return id
  }
  etat.reglages = [reglagesInitiaux('Ma ferme', true)]
  etat.aliments = alimentsInitiaux()

  const maternite = ajouter('logements', { nom: 'Maternité', type: 'reproducteurs', surfaceM2: 7 })
  const parcA = ajouter('logements', { nom: 'Parc A', type: 'engraissement', surfaceM2: 1.5 })
  const parcB = ajouter('logements', { nom: 'Parc B', type: 'engraissement', surfaceM2: 2.5 })
  ajouter('logements', { nom: 'Parc C', type: 'engraissement', surfaceM2: 2, vide: { debut: j(-9), fin: j(5) } })

  const animal = (nom: string, sexe: 'F' | 'M', race: string, robe: Robe, ageJours: number, parents: Partial<Animal> = {}) =>
    ajouter('animaux', { nom, sexe, race, robe, naissance: j(-ageJours), arrivee: j(-Math.min(ageJours, 260)), logementId: maternite, statut: 'actif', ...parents })
  const titan = animal('Titan', 'M', 'Géant des Flandres', 'gris', 640)
  const cacao = animal('Cacao', 'M', 'Fauve de Bourgogne', 'fauve', 510)
  const caramel = animal('Caramel', 'F', 'Fauve de Bourgogne', 'fauve', 480)
  const noisette = animal('Noisette', 'F', 'Papillon', 'tachete', 420)
  const perle = animal('Perle', 'F', 'Néo-Zélandais', 'blanc', 560)
  const vanille = animal('Vanille', 'F', 'Californien', 'blanc', 390)
  const cannelle = animal('Cannelle', 'F', 'Fauve de Bourgogne', 'brun', 445)
  const ebene = animal('Ébène', 'F', 'Alaska', 'noir', 610)
  animal('Praline', 'F', 'Papillon', 'tachete', 146, { mereId: noisette, pereId: titan })

  const cycle = (femelleId: string, maleId: string, saillie: number, suite: Partial<Cycle> = {}) => ajouter('cycles', { femelleId, maleId, saillie: j(saillie), ...suite })
  /** Cycle terminé : saillie, naissance à 31 jours, sevrage à 35 jours. */
  const passe = (femelleId: string, maleId: string, saillie: number, vivants: number, morts: number, sevres: number, lotId?: string) =>
    cycle(femelleId, maleId, saillie, {
      palpation: { date: j(saillie + 14), positive: true }, nidPoseLe: j(saillie + 28), miseBas: { date: j(saillie + 31), vivants, morts },
      nidRetireLe: j(saillie + 52), sevrage: { date: j(saillie + 66), sevres, lotId },
    })
  passe(perle, titan, -192, 8, 0, 7)
  passe(caramel, cacao, -170, 7, 1, 7)
  passe(vanille, titan, -160, 6, 0, 5)
  passe(cannelle, titan, -150, 9, 0, 8)
  passe(noisette, cacao, -128, 8, 1, 7)

  const lotA = ajouter('lots', { nom: 'Lot Caramel', debut: j(-29), naissance: j(-64), effectif: 23, race: 'Fauve de Bourgogne', sexe: 'mixte', objectif: 'engraissement', logementId: parcA })
  const lotB = ajouter('lots', { nom: 'Lot Cannelle', debut: j(-8), naissance: j(-43), effectif: 21, race: 'Croisé', sexe: 'mixte', objectif: 'engraissement', logementId: parcB })
  passe(caramel, cacao, -95, 8, 0, 8, lotA)
  passe(cannelle, titan, -74, 9, 1, 8, lotB)

  cycle(caramel, cacao, -30, { palpation: { date: j(-16), positive: true } })
  cycle(noisette, cacao, -14)
  cycle(perle, titan, -66, { palpation: { date: j(-52), positive: true }, nidPoseLe: j(-38), miseBas: { date: j(-35), vivants: 8, morts: 0 }, nidRetireLe: j(-14) })
  cycle(perle, titan, -24, { palpation: { date: j(-10), positive: true } })
  const petitsVanille = cycle(vanille, titan, -42, { palpation: { date: j(-28), positive: true }, nidPoseLe: j(-14), miseBas: { date: j(-11), vivants: 8, morts: 1 } })
  cycle(cannelle, titan, -9)
  cycle(ebene, titan, -52, { palpation: { date: j(-38), positive: false } })
  cycle(ebene, titan, -36, { palpation: { date: j(-22), positive: false } })

  ajouter('pertes', { cible: { type: 'lot', id: lotA }, type: 'mort', date: j(-18), nombre: 1, motif: 'Diarrhée' })
  ajouter('pertes', { cible: { type: 'portee', id: petitsVanille }, type: 'mort', date: j(-7), nombre: 1 })
  for (const [jours, g] of [[-29, 860], [-22, 1090], [-15, 1330], [-8, 1580], [-1, 1815]] as const) ajouter('pesees', { cible: { type: 'lot', id: lotA }, date: j(jours), grammes: g })
  ajouter('pesees', { cible: { type: 'lot', id: lotB }, date: j(-8), grammes: 840 })

  ajouter('mouvements', { alimentId: 'reproduction', date: j(-20), type: 'comptage', kg: 18 })
  ajouter('mouvements', { alimentId: 'reproduction', date: j(-8), type: 'achat', kg: 25 })
  ajouter('mouvements', { alimentId: 'engraissement', date: j(-12), type: 'comptage', kg: 10 })
  ajouter('mouvements', { alimentId: 'engraissement', date: j(-5), type: 'achat', kg: 25 })

  ajouter('produits', { nom: 'Désinfectant du bâtiment', role: 'Désinfection des cages vides', dose: "Suivre l'étiquette", frequence: 'Entre deux lots', attenteJours: 0 })
  ajouter('soins', { type: 'traitement', nom: 'Traitement prescrit (exemple)', cible: { type: 'lot', id: lotB }, date: j(-3), faitLe: j(-3), attenteJours: 8 })
  ajouter('soins', { type: 'vaccin', nom: 'Vaccin de votre vétérinaire', cible: { type: 'tous', id: '' }, date: j(6), attenteJours: 0 })

  ajouter('taches', { titre: 'Nettoyer les cages', categorie: 'hygiene', date: aujourdhui, repeteJours: 7, faites: [j(-7), j(-14)], terminee: false, logementId: maternite })
  ajouter('taches', { titre: 'Désinfecter les mangeoires', categorie: 'hygiene', date: j(3), repeteJours: 30, faites: [j(-27)], terminee: false })
  return etat
}
