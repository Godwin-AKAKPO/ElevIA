import { z } from 'zod'

/** Source unique des formes de données. Les écrans n'en importent que les types, zod ne sert qu'à la restauration. */
const jour = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const entier = z.number().int().min(0)
const base = { id: z.string().min(1), createdAt: z.number(), updatedAt: z.number(), deletedAt: z.number().nullable() }
const cible = z.object({ type: z.enum(['animal', 'lot', 'tous']), id: z.string() })

export const schemas = {
  animaux: z.object({
    ...base, nom: z.string(), sexe: z.enum(['F', 'M']), naissance: jour.optional(), arrivee: jour, race: z.string(),
    robe: z.enum(['blanc', 'gris', 'fauve', 'brun', 'noir', 'tachete']), logementId: z.string().optional(),
    pereId: z.string().optional(), mereId: z.string().optional(),
    statut: z.enum(['actif', 'reforme', 'vendu', 'mort']), sortieLe: jour.optional(), note: z.string().optional(),
  }),
  lots: z.object({
    ...base, nom: z.string(), debut: jour, naissance: jour, effectif: entier, race: z.string(),
    sexe: z.enum(['F', 'M', 'mixte']), objectif: z.enum(['engraissement', 'reproduction']),
    logementId: z.string().optional(), cycleId: z.string().optional(),
  }),
  cycles: z.object({
    ...base, femelleId: z.string(), maleId: z.string().optional(), saillie: jour,
    palpation: z.object({ date: jour, positive: z.boolean() }).optional(), nidPoseLe: jour.optional(),
    miseBas: z.object({ date: jour, vivants: entier, morts: entier }).optional(), nidRetireLe: jour.optional(),
    sevrage: z.object({ date: jour, sevres: entier, lotId: z.string().optional() }).optional(), echecLe: jour.optional(),
  }),
  taches: z.object({
    ...base, titre: z.string(), categorie: z.enum(['reproduction', 'sante', 'hygiene', 'alimentation', 'autre']),
    date: jour, repeteJours: entier.optional(), faites: z.array(jour), terminee: z.boolean(), logementId: z.string().optional(),
  }),
  soins: z.object({
    ...base, type: z.enum(['vaccin', 'traitement']), nom: z.string(), produitId: z.string().optional(), cible, date: jour,
    faitLe: jour.optional(), repeteJours: entier.optional(), attenteJours: entier, note: z.string().optional(),
  }),
  produits: z.object({ ...base, nom: z.string(), role: z.string(), dose: z.string(), frequence: z.string(), attenteJours: entier }),
  aliments: z.object({ ...base, nom: z.string() }),
  mouvements: z.object({ ...base, alimentId: z.string(), date: jour, type: z.enum(['achat', 'comptage']), kg: z.number().min(0) }),
  logements: z.object({
    ...base, nom: z.string(), type: z.enum(['reproducteurs', 'engraissement']), surfaceM2: z.number().positive(),
    vide: z.object({ debut: jour, fin: jour }).optional(),
  }),
  pertes: z.object({
    ...base, cible: z.object({ type: z.enum(['lot', 'portee']), id: z.string() }), type: z.enum(['mort', 'sortie']),
    date: jour, nombre: entier, motif: z.string().optional(),
  }),
  pesees: z.object({ ...base, cible: z.object({ type: z.enum(['animal', 'lot']), id: z.string() }), date: jour, grammes: z.number().positive() }),
  /** Échéance calculée que l'éleveur a repoussée ou ignorée. */
  reports: z.object({ ...base, jusquau: jour.optional(), ignoree: z.boolean() }),
  reglages: z.object({
    ...base, nomElevage: z.string(), exemple: z.boolean(), derniereSauvegarde: jour.optional(),
    parametres: z.record(z.string(), z.number().positive()),
    rations: z.record(z.string(), z.object({ alimentId: z.string(), grammes: z.number().min(0) })),
  }),
}

export type Tables = { [K in keyof typeof schemas]: z.infer<(typeof schemas)[K]> }
export type NomTable = keyof Tables
export type Etat = { [K in NomTable]: Tables[K][] }
export type Animal = Tables['animaux']
export type Lot = Tables['lots']
export type Cycle = Tables['cycles']
export type TacheManuelle = Tables['taches']
export type Soin = Tables['soins']
export type Produit = Tables['produits']
export type Logement = Tables['logements']
export type Reglages = Tables['reglages']
export type Categorie = TacheManuelle['categorie']
export type Robe = Animal['robe']
