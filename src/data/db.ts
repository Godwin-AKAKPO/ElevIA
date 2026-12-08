import Dexie, { type Table } from 'dexie'
import { STADES } from '../domain/species/lapin'
import type { Etat, NomTable, Reglages, Tables } from './schema'

export const NOMS_TABLES = [
  'animaux', 'lots', 'cycles', 'taches', 'soins', 'produits', 'aliments', 'mouvements', 'logements', 'pertes', 'pesees', 'reports', 'reglages',
] as const satisfies readonly NomTable[]

export const db = new Dexie('elevage')
db.version(1).stores(Object.fromEntries(NOMS_TABLES.map((n) => [n, 'id'])))

type Meta = 'createdAt' | 'updatedAt' | 'deletedAt'
/** Une ligne telle que les écrans la créent : les champs techniques sont ajoutés ici. */
export type Nouveau<T> = Omit<T, Meta | 'id'> & { id?: string }

export async function lireEtat(): Promise<Etat> {
  const listes = await db.transaction('r', db.tables, () => Promise.all(NOMS_TABLES.map((n) => db.table(n).toArray())))
  return Object.fromEntries(NOMS_TABLES.map((n, i) => [n, listes[i]!.filter((x) => x.deletedAt === null)])) as unknown as Etat
}

// randomUUID n'existe pas en HTTP simple, utilisé pour tester depuis un téléphone sur le réseau local.
export const nouvelId = (): string =>
  crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), (o) => o.toString(16).padStart(2, '0')).join('')

export interface Ecriture {
  creer<N extends NomTable>(table: N, ligne: Nouveau<Tables[N]>): Promise<string>
  modifier<N extends NomTable>(table: N, id: string, champs: Partial<Tables[N]>): Promise<void>
  supprimer(table: NomTable, id: string): Promise<void>
}

/** Exécute des écritures d'un seul bloc et renvoie la fonction qui les annule toutes. */
export async function executer(ecrire: (e: Ecriture) => Promise<unknown>): Promise<() => Promise<void>> {
  const avant: { table: NomTable; id: string; ligne?: unknown }[] = []
  const poser = async (nom: NomTable, id: string, calculer: (ancienne: Record<string, unknown> | undefined) => object) => {
    const table = db.table(nom) as Table
    const ancienne = await table.get(id)
    avant.push({ table: nom, id, ligne: ancienne })
    await table.put(calculer(ancienne))
  }
  // `async` est nécessaire : Dexie s'en sert pour garder la transaction ouverte entre deux `await`.
  await db.transaction('rw', db.tables, async () => {
    await ecrire({
      async creer(table, ligne) {
        const id = ligne.id ?? nouvelId()
        const t = Date.now()
        await poser(table, id, (a) => ({ ...ligne, id, createdAt: (a?.createdAt as number) ?? t, updatedAt: t, deletedAt: null }))
        return id
      },
      modifier: (table, id, champs) => poser(table, id, (a) => {
        if (!a) throw new Error(`Élément introuvable : ${table} ${id}`)
        return { ...a, ...champs, updatedAt: Date.now() }
      }),
      supprimer: (table, id) => poser(table, id, (a) => ({ ...a, id, updatedAt: Date.now(), deletedAt: Date.now() })),
    })
  })
  return async () => {
    await db.transaction('rw', db.tables, async () => {
      for (const { table, id, ligne } of avant.reverse()) {
        if (ligne) await db.table(table).put(ligne)
        else await db.table(table).delete(id)
      }
    })
  }
}

export async function remplacerTout(etat: Partial<Etat>): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const n of NOMS_TABLES) {
      await db.table(n).clear()
      await db.table(n).bulkPut(etat[n] ?? [])
    }
  })
}

const meta = () => ({ createdAt: Date.now(), updatedAt: Date.now(), deletedAt: null })

export const reglagesInitiaux = (nomElevage: string, exemple: boolean): Reglages => ({
  ...meta(), id: 'reglages', nomElevage, exemple, parametres: {},
  rations: Object.fromEntries(Object.entries(STADES).map(([s, x]) => [s, { alimentId: x.aliment, grammes: x.grammes }])),
})
export const alimentsInitiaux = () => [
  { ...meta(), id: 'reproduction', nom: 'Granulé mères' },
  { ...meta(), id: 'engraissement', nom: 'Granulé jeunes' },
]

export async function creerElevageVide(nom: string): Promise<void> {
  await remplacerTout({ reglages: [reglagesInitiaux(nom, false)], aliments: alimentsInitiaux() })
}
