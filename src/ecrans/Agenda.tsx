import { CalendarPlus, ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useState } from 'react'
import { ajouterJours, ajouterMois, dateLongue, formater, moisLong, versDate } from '../domain/dates'
import type { TacheAgenda } from '../domain/elevage'
import { BoutonLien, CATEGORIES, Page, Section, Vide } from '../ui/base'
import { Segments } from '../ui/champs'
import { useElevage, useFeuille } from '../ui/contexte'
import { telecharger, versCalendrier } from '../ui/ics'
import { ListeTaches } from '../ui/LigneTache'

const lundi = (j: string) => ajouterJours(j, -((versDate(j).getDay() + 6) % 7))

export default function Agenda() {
  const e = useElevage()
  const { ouvrir } = useFeuille()
  const [vue, setVue] = useState<'semaine' | 'mois'>('semaine')
  const [jour, setJour] = useState(e.aujourdhui)
  const taches = e.agenda()
  const parJour = new Map<string, TacheAgenda[]>()
  for (const t of taches) parJour.set(t.date, [...(parJour.get(t.date) ?? []), t])
  const enRetard = taches.filter((t) => t.date < e.aujourdhui && !t.conseil)
  const debutMois = `${jour.slice(0, 7)}-01`
  const debut = lundi(vue === 'semaine' ? jour : debutMois)
  const fin = vue === 'semaine' ? ajouterJours(debut, 6) : ajouterJours(lundi(ajouterJours(ajouterMois(debutMois, 1), -1)), 6)
  const jours: string[] = []
  for (let d = debut; d <= fin; d = ajouterJours(d, 1)) jours.push(d)
  const aller = (sens: number) => setJour(vue === 'semaine' ? ajouterJours(jour, 7 * sens) : ajouterMois(debutMois, sens))
  const duJour = parJour.get(jour) ?? []
  const suite = taches.filter((t) => t.date > jour && t.date <= (vue === 'semaine' ? fin : ajouterJours(ajouterMois(debutMois, 1), -1)))
  const aVenir = taches.filter((t) => t.date >= e.aujourdhui)
  return (
    <Page titre="Agenda" action={<button type="button" onClick={() => ouvrir({ type: 'tache' })} aria-label="Planifier une tâche" className="appui grid size-12 place-items-center rounded-full bg-marque-doux text-marque"><Plus aria-hidden /></button>}>
      <div className="mt-2 rounded-3xl bg-surface p-3">
        <Segments nom="vue" label="" valeur={vue} changer={setVue} options={[['semaine', 'Semaine'], ['mois', 'Mois']]} />
        <div className="mt-2 flex items-center justify-between">
          <button type="button" onClick={() => aller(-1)} aria-label={vue === 'semaine' ? 'Semaine précédente' : 'Mois précédent'} className="appui grid size-12 place-items-center rounded-full"><ChevronLeft aria-hidden /></button>
          <h2 className="text-lg font-bold first-letter:uppercase">{moisLong(jour)}</h2>
          <button type="button" onClick={() => aller(1)} aria-label={vue === 'semaine' ? 'Semaine suivante' : 'Mois suivant'} className="appui grid size-12 place-items-center rounded-full"><ChevronRight aria-hidden /></button>
        </div>
        <div className="grid grid-cols-7 text-center text-sm font-semibold text-encre-2" aria-hidden>{['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((x, i) => <span key={i}>{x}</span>)}</div>
        <div className="mt-1 grid grid-cols-7 gap-y-1">
          {jours.map((d) => {
            const l = parJour.get(d) ?? []
            const categories = [...new Set(l.map((t) => t.categorie))].slice(0, 3)
            return (
              <button key={d} type="button" aria-pressed={d === jour} aria-current={d === e.aujourdhui ? 'date' : undefined} onClick={() => setJour(d)} aria-label={`${dateLongue(d)}, ${l.length} tâche${l.length > 1 ? 's' : ''}`} className={`group appui mx-auto flex h-13 w-full max-w-13 flex-col items-center justify-center rounded-2xl aria-pressed:bg-marque aria-pressed:text-sur-marque ${vue === 'mois' && d.slice(0, 7) !== jour.slice(0, 7) ? 'text-encre-2' : ''} ${d === e.aujourdhui ? 'font-bold text-marque ring-2 ring-marque ring-inset' : 'font-medium'}`}>
                <span className="leading-tight">{formater(d, 'd')}</span>
                <span className="mt-1 flex h-1.5 gap-0.5">{categories.map((c) => <span key={c} className={`size-1.5 rounded-full group-aria-pressed:bg-sur-marque ${CATEGORIES[c].point}`} />)}</span>
              </button>
            )
          })}
        </div>
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 px-2 text-sm text-encre-2">{[...new Set(jours.flatMap((d) => (parJour.get(d) ?? []).map((t) => t.categorie)))].map((c) => <li key={c} className="flex items-center gap-1.5"><span className={`size-2 rounded-full ${CATEGORIES[c].point}`} />{CATEGORIES[c].nom}</li>)}</ul>
      </div>
      {enRetard.length > 0 && jour === e.aujourdhui && <Section titre="En retard"><ListeTaches taches={enRetard} /></Section>}
      <Section titre={jour === e.aujourdhui ? "Aujourd'hui" : dateLongue(jour).replace(/^./, (x) => x.toUpperCase())}>{duJour.length ? <ListeTaches taches={duJour} /> : <Vide titre="Rien ce jour-là">Touchez un autre jour, ou ajoutez une tâche avec +.</Vide>}</Section>
      {suite.length > 0 && <Section titre={vue === 'semaine' ? 'Ensuite cette semaine' : 'Ensuite ce mois-ci'}><ListeTaches taches={suite} dates /></Section>}
      {aVenir.length > 0 && <p className="mt-6 flex items-center gap-2 px-1 text-encre-2"><CalendarPlus size={20} className="shrink-0" aria-hidden /><BoutonLien onClick={() => telecharger('agenda-elevage.ics', versCalendrier(aVenir), 'text/calendar')}>Copier les échéances dans mon calendrier</BoutonLien></p>}
    </Page>
  )
}
