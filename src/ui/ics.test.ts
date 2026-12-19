import { expect, it } from 'vitest'
import { versCalendrier } from './ics'

it("exporte une journée entière, avec rappel et caractères protégés", () => {
  const t = versCalendrier([{ cle: 'c:mise-bas', type: 'mise-bas', categorie: 'reproduction', titre: 'Mise bas prévue', sujet: 'Lila, F-1', date: '2026-12-31', sourceId: 'c' }])
  expect(t).toContain('DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101\r\n')
  expect(t).toContain('SUMMARY:Mise bas prévue (Lila\\, F-1)')
  expect(t).toContain('UID:c:mise-bas@elevage')
  expect(t.endsWith('END:VCALENDAR\r\n')).toBe(true)
})
