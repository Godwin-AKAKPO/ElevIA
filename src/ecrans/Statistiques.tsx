import { useState } from 'react'
import { ajouterJours } from '../domain/dates'
import { Carte, nombre, Page, pluriel, Section, Vide } from '../ui/base'
import { Segments } from '../ui/champs'
import { useElevage } from '../ui/contexte'
import { BarresNaissances } from '../ui/graphiques'
import { Conseils } from './Accueil'

export default function Statistiques() {
  const e = useElevage()
  const [periode, setPeriode] = useState<'90' | '365' | 'tout'>('365')
  const s = e.performances(periode === 'tout' ? null : ajouterJours(e.aujourdhui, -Number(periode)))
  const mois = e.naissancesParMois()
  const conseils = e.conseils()
  const pc = (n: number | null) => (n === null ? null : `${nombre(n * 100, 1)} %`)
  const mesures: [string, string | null, string][] = [
    ['Saillies réussies', pc(s.reussite), `Sur ${pluriel(s.sailliesConclues, 'saillie')} au résultat connu`], ['Nés vivants par portée', s.nesParPortee === null ? null : nombre(s.nesParPortee, 1), `${pluriel(s.nes, 'petit')}, ${pluriel(s.portees, 'portée')}`],
    ['Sevrés par portée', s.sevresParPortee === null ? null : nombre(s.sevresParPortee, 1), `${pluriel(s.sevres, 'petit sevré', 'petits sevrés')}`], ['Mortalité avant sevrage', pc(s.mortaliteAvantSevrage), 'Nés vivants mais pas sevrés'],
    ['Mortalité en engraissement', pc(s.mortaliteEngraissement), 'Morts dans les lots'], ['Croissance moyenne', s.croissance === null ? null : `${nombre(s.croissance)} g`, 'Par lapin et par jour, lots pesés deux fois'],
  ]
  return (
    <Page titre="Performances" retour="/plus">
      <div className="mt-2"><Segments nom="periode" label="Période" valeur={periode} changer={setPeriode} options={[['90', '3 mois'], ['365', '12 mois'], ['tout', 'Tout']]} /></div>
      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">{mesures.map(([nom, v, detail]) => <Carte key={nom} className="p-4!"><p className="leading-tight font-semibold">{nom}</p>{v ? <><p className="mt-1.5 font-titre text-3xl font-bold tracking-tight text-marque">{v}</p><p className="mt-1 text-sm leading-snug text-encre-2">{detail}</p></> : <p className="mt-1.5 text-encre-2">Pas encore de données</p>}</Carte>)}</div>
      <Section titre="Nés vivants, 6 derniers mois">{mois.some((m) => m.portees) ? <BarresNaissances mois={mois} /> : <Vide titre="Aucune naissance">Les mises bas notées apparaîtront ici, mois par mois.</Vide>}</Section>
      {conseils.length > 0 && <Section titre="Conseils"><Conseils conseils={conseils} /></Section>}
    </Page>
  )
}
