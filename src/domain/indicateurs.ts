/** Jours entiers couverts par le stock. `null` si rien n'est consommé : la durée n'a alors pas de sens. */
export function joursDeStock(stockKg: number, rationKg: number): number | null {
  if (rationKg <= 0) return null
  // La marge absorbe les erreurs d'arrondi des décimaux (0,3 / 0,1 donne 2,9999…).
  return Math.max(0, Math.floor(stockKg / rationKg + 1e-9))
}

/** Taux entre 0 et 1, ou `null` sans données : on ne montre jamais un faux 0 %. */
export const taux = (partie: number, total: number): number | null => (total > 0 ? partie / total : null)
export const somme = (l: number[]): number => l.reduce((a, b) => a + b, 0)

export interface Densite { animaux: number; maximum: number; surcharge: number }
export const densite = (animaux: number, maximum: number): Densite => ({ animaux, maximum, surcharge: Math.max(0, animaux - maximum) })
