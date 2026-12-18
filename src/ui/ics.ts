import { ajouterJours } from '../domain/dates'
import type { TacheAgenda } from '../domain/elevage'

const proteger = (t: string) => t.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n')

/** Événements sur la journée, avec un rappel à 7 h. */
export function versCalendrier(taches: TacheAgenda[]): string {
  const tampon = new Date().toISOString().replace(/[-:]|\.\d+/g, '')
  const evenements = taches.flatMap((t) => [
    'BEGIN:VEVENT', `UID:${t.cle}@elevage`, `DTSTAMP:${tampon}`, `DTSTART;VALUE=DATE:${t.date.replaceAll('-', '')}`,
    `DTEND;VALUE=DATE:${ajouterJours(t.date, 1).replaceAll('-', '')}`, `SUMMARY:${proteger(`${t.titre} (${t.sujet})`)}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Rappel', 'TRIGGER:PT7H', 'END:VALARM', 'END:VEVENT',
  ])
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Elevage//FR', ...evenements, 'END:VCALENDAR', ''].join('\r\n')
}

export function telecharger(nom: string, contenu: string, type: string) {
  const url = URL.createObjectURL(new Blob([contenu], { type }))
  Object.assign(document.createElement('a'), { href: url, download: nom }).click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
