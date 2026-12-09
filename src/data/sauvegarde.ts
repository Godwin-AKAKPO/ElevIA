import { z } from 'zod'
import { db, NOMS_TABLES } from './db'
import { schemas, type Etat, type NomTable } from './schema'

const VERSION = 1
const enveloppe = z.object({ application: z.literal('elevage'), version: z.number(), date: z.string(), donnees: z.record(z.string(), z.array(z.unknown())) })

export async function creerFichier(date: string): Promise<string> {
  const listes = await db.transaction('r', db.tables, () => Promise.all(NOMS_TABLES.map((n) => db.table(n).toArray())))
  return JSON.stringify({ application: 'elevage', version: VERSION, date, donnees: Object.fromEntries(NOMS_TABLES.map((n, i) => [n, listes[i]])) })
}

/** Vérifie tout le fichier avant de toucher aux données. Lève une erreur lisible sinon. */
export function lireFichier(texte: string): { date: string; donnees: Etat } {
  let brut: unknown
  try { brut = JSON.parse(texte) } catch { throw new Error("Ce fichier n'est pas une sauvegarde de l'application.") }
  const e = enveloppe.safeParse(brut)
  if (!e.success) throw new Error("Ce fichier n'est pas une sauvegarde de l'application.")
  if (e.data.version > VERSION) throw new Error("Cette sauvegarde vient d'une version plus récente. Mettez l'application à jour.")
  const donnees: Record<string, unknown[]> = {}
  for (const n of NOMS_TABLES) {
    const r = z.array(schemas[n as NomTable] as z.ZodType).safeParse(e.data.donnees[n] ?? [])
    if (!r.success) throw new Error("La sauvegarde est abîmée. Vos données actuelles n'ont pas été modifiées.")
    donnees[n] = r.data
  }
  if (!donnees.reglages?.length) throw new Error("La sauvegarde est incomplète. Vos données actuelles n'ont pas été modifiées.")
  return { date: e.data.date, donnees: donnees as unknown as Etat }
}
