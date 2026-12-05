import { addMonths } from 'date-fns/addMonths'
import { differenceInMonths } from 'date-fns/differenceInMonths'
import { addDays } from 'date-fns/addDays'
import { differenceInCalendarDays } from 'date-fns/differenceInCalendarDays'
import { format } from 'date-fns/format'
import { fr } from 'date-fns/locale/fr'
import { parse } from 'date-fns/parse'

/** Date locale sans heure, au format AAAA-MM-JJ. */
export type JourISO = string

const FORMAT = 'yyyy-MM-dd'

export const versDate = (jour: JourISO): Date => parse(jour, FORMAT, new Date(2000, 0, 1))
export const versJour = (date: Date): JourISO => format(date, FORMAT)
export const ajouterJours = (jour: JourISO, n: number): JourISO => versJour(addDays(versDate(jour), n))

/** Nombre de jours de `debut` à `fin` : positif si `fin` est après. */
export const joursEntre = (debut: JourISO, fin: JourISO): number =>
  differenceInCalendarDays(versDate(fin), versDate(debut))

export const dateLongue = (jour: JourISO): string => format(versDate(jour), 'EEEE d MMMM', { locale: fr })

export function dateRelative(jour: JourISO, aujourdhui: JourISO): string {
  const ecart = joursEntre(aujourdhui, jour)
  if (ecart === 0) return "Aujourd'hui"
  if (ecart === 1) return 'Demain'
  if (ecart === -1) return 'En retard de 1 jour'
  if (ecart < 0) return `En retard de ${-ecart} jours`
  return `Dans ${ecart} jours`
}

export const ajouterMois = (jour: JourISO, n: number): JourISO => versJour(addMonths(versDate(jour), n))
export const dateCourte = (jour: JourISO): string => format(versDate(jour), 'd MMM yyyy', { locale: fr })
export const moisLong = (jour: JourISO): string => format(versDate(jour), 'MMMM yyyy', { locale: fr })
export const formater = (jour: JourISO, modele: string): string => format(versDate(jour), modele, { locale: fr })

export function age(naissance: JourISO, jour: JourISO): string {
  const jours = joursEntre(naissance, jour)
  if (jours < 0) return 'pas encore né'
  if (jours < 61) return jours <= 1 ? `${jours} jour` : `${jours} jours`
  const mois = differenceInMonths(versDate(jour), versDate(naissance))
  if (mois < 24) return `${mois} mois`
  const reste = mois % 12
  return `${Math.floor(mois / 12)} ans${reste ? ` et ${reste} mois` : ''}`
}
