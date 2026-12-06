/**
 * Valeurs indicatives, à valider par un vétérinaire ou un technicien.
 * L'éleveur peut les modifier dans les Réglages.
 */
export interface ParametresLapin {
  palpationApresSaillie: number
  boiteANidApresSaillie: number
  miseBasApresSaillie: number
  /** Écart toléré autour de la mise bas prévue, en jours. */
  toleranceMiseBas: number
  retraitNidApresMiseBas: number
  saillieApresMiseBas: number
  sevrageApresMiseBas: number
  /** En mois. */
  premiereSaillieFemelle: number
  premiereSaillieMale: number
  surfaceParReproducteur: number
  densiteEngraissement: number
  /** Âge, en jours, auquel un lot change de stade d'aliment. */
  debutCroissance: number
  debutFinition: number
}

export const lapin: ParametresLapin = {
  palpationApresSaillie: 14,
  boiteANidApresSaillie: 28,
  miseBasApresSaillie: 31,
  toleranceMiseBas: 2,
  retraitNidApresMiseBas: 21,
  saillieApresMiseBas: 11,
  sevrageApresMiseBas: 35,
  premiereSaillieFemelle: 5,
  premiereSaillieMale: 6,
  surfaceParReproducteur: 0.5,
  densiteEngraissement: 14,
  debutCroissance: 50,
  debutFinition: 70,
}

export const STADES = {
  repos: { nom: 'Reproducteur au repos', grammes: 130, aliment: 'reproduction' },
  gestante: { nom: 'Femelle gestante', grammes: 170, aliment: 'reproduction' },
  allaitante: { nom: 'Femelle allaitante', grammes: 350, aliment: 'reproduction' },
  demarrage: { nom: 'Jeunes, démarrage', grammes: 80, aliment: 'engraissement' },
  croissance: { nom: 'Jeunes, croissance', grammes: 110, aliment: 'engraissement' },
  finition: { nom: 'Jeunes, finition', grammes: 130, aliment: 'engraissement' },
} as const
export type Stade = keyof typeof STADES
