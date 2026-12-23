import { Plus, Search, Users } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { age } from '../domain/dates'
import { STADES } from '../domain/species/lapin'
import { Bouton, LigneLien, Liste, Page, pluriel, Section, Statuts, Vide } from '../ui/base'
import { useElevage, useFeuille } from '../ui/contexte'
import { Portrait } from '../ui/Lapin'

const PAS = 40
/** Affiche la suite d'une longue liste quand on approche de la fin. */
function Suite({ afficher }: { afficher: () => void }) {
  const ref = useRef<HTMLLIElement>(null)
  useEffect(() => {
    const o = new IntersectionObserver((l) => { if (l.some((x) => x.isIntersecting)) afficher() }, { rootMargin: '600px' })
    o.observe(ref.current!)
    return () => o.disconnect()
  }, [afficher])
  return <li ref={ref} aria-hidden className="h-px" />
}

const FILTRES = [['tous', 'Tous'], ['F', 'Femelles'], ['M', 'Mâles'], ['lots', 'Lots'], ['sortis', 'Sortis']] as const

export default function Animaux() {
  const e = useElevage()
  const { ouvrir } = useFeuille()
  const [filtre, setFiltre] = useState<(typeof FILTRES)[number][0]>('tous')
  const [recherche, setRecherche] = useState('')
  const [limite, setLimite] = useState(PAS)
  const simplifier = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  const correspond = (...t: string[]) => t.some((x) => simplifier(x).includes(simplifier(recherche.trim())))
  const animaux = filtre === 'lots' ? [] : e.etat.animaux
    .filter((a) => (filtre === 'sortis' ? a.statut !== 'actif' : a.statut === 'actif' && (filtre === 'tous' || a.sexe === filtre)) && correspond(a.nom, a.race))
    .sort((a, b) => a.nom.localeCompare(b.nom))
  const lots = filtre === 'F' || filtre === 'M' ? [] : e.etat.lots
    .filter((l) => (filtre === 'sortis' ? e.effectifLot(l) === 0 : e.effectifLot(l) > 0) && correspond(l.nom, l.race)).sort((a, b) => b.debut.localeCompare(a.debut))
  const rien = !animaux.length && !lots.length
  return (
    <Page titre="Animaux" action={<button type="button" onClick={() => ouvrir({ type: filtre === 'lots' ? 'lot' : 'animal' })} aria-label={filtre === 'lots' ? 'Ajouter un lot' : 'Ajouter un animal'} className="appui grid size-12 place-items-center rounded-full bg-marque-doux text-marque"><Plus aria-hidden /></button>}>
      <label className="relative mt-2 block"><span className="sr-only">Rechercher</span><Search size={20} className="absolute top-4 left-4 text-encre-2" aria-hidden />
        <input type="search" value={recherche} onChange={(x) => setRecherche(x.target.value)} placeholder="Nom ou race" className="min-h-13 w-full rounded-2xl bg-surface pr-4 pl-12 placeholder:text-encre-2" /></label>
      <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
        {FILTRES.map(([v, t]) => <button key={v} type="button" aria-pressed={filtre === v} onClick={() => setFiltre(v)} className="appui min-h-12 shrink-0 rounded-full bg-surface px-5 font-semibold text-encre-2 aria-pressed:bg-marque aria-pressed:text-sur-marque">{t}</button>)}
      </div>
      {rien && <div className="mt-6">{recherche ? <Vide titre="Aucun résultat">Rien ne correspond à « {recherche} ».</Vide> : filtre === 'sortis' ? <Vide titre="Aucune sortie">Les animaux vendus, réformés ou morts apparaîtront ici.</Vide> : (
        <Vide titre={filtre === 'lots' ? 'Aucun lot' : 'Aucun animal'} bouton={<Bouton onClick={() => ouvrir({ type: filtre === 'lots' ? 'lot' : 'animal' })}>{filtre === 'lots' ? 'Ajouter un lot' : 'Ajouter un animal'}</Bouton>}>{filtre === 'lots' ? 'Un lot se crée ici, ou tout seul au sevrage.' : 'Ajoutez vos reproducteurs pour suivre leurs portées.'}</Vide>)}</div>}
      {lots.length > 0 && <Section titre="Lots"><Liste longue>{lots.map((l) => <li key={l.id}><LigneLien to={`/lots/${l.id}`} icone={<span className="grid size-13 place-items-center rounded-[32%] bg-alimentation-doux text-alimentation"><Users aria-hidden /></span>} titre={l.nom} detail={`${pluriel(e.effectifLot(l), 'lapin')}, ${age(l.naissance, e.aujourdhui)}, ${STADES[e.stadeLot(l)].nom.replace('Jeunes, ', '')}`} /></li>)}</Liste></Section>}
      {animaux.length > 0 && <Section titre={filtre === 'sortis' ? 'Reproducteurs sortis' : 'Reproducteurs'}><Liste longue>{animaux.slice(0, limite).map((a) => <li key={a.id}><LigneLien to={`/animaux/${a.id}`} nomTransition={`portrait-${a.id}`} icone={<Portrait robe={a.robe} />} titre={a.nom} detail={<Statuts animal={a} />} /></li>)}{animaux.length > limite && <Suite key={limite} afficher={() => setLimite(limite + PAS)} />}</Liste></Section>}
    </Page>
  )
}
