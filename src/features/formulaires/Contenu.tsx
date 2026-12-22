import { Baby, CalendarPlus, Heart, PackagePlus, Rabbit, Scale, Skull, Syringe, Users } from 'lucide-react'
import { Link } from 'react-router'
import { ajouterJours, dateLongue, dateRelative } from '../../domain/dates'
import { Avis, Bouton, CATEGORIES } from '../../ui/base'
import { demandeSaisie, useActions, useElevage, useFeuille, useTraiter, type Feuille } from '../../ui/contexte'
import { telecharger, versCalendrier } from '../../ui/ics'
import { FormAnimal, FormLot, FormPerte, FormPesee } from './animaux'
import { FormAliment, FormLogement, FormMouvement, FormProduit, FormSoin, FormTache, FormVide } from './gestion'
import { FormMiseBas, FormPalpation, FormSaillie, FormSevrage } from './reproduction'

export default function Contenu({ feuille: f }: { feuille: Feuille }) {
  switch (f.type) {
    case 'menu': return <Menu />
    case 'animal': return <FormAnimal id={f.id} />
    case 'lot': return <FormLot id={f.id} />
    case 'saillie': return <FormSaillie femelleId={f.femelleId} />
    case 'palpation': return <FormPalpation cycleId={f.cycleId} />
    case 'misebas': return <FormMiseBas cycleId={f.cycleId} />
    case 'sevrage': return <FormSevrage cycleId={f.cycleId} />
    case 'soin': return <FormSoin cible={f.cible} produitId={f.produitId} />
    case 'pesee': return <FormPesee cible={f.cible} />
    case 'perte': return <FormPerte cible={f.cible} />
    case 'mouvement': return <FormMouvement alimentId={f.alimentId} />
    case 'tache': return <FormTache {...f} />
    case 'logement': return <FormLogement id={f.id} />
    case 'produit': return <FormProduit id={f.id} />
    case 'aliment': return <FormAliment id={f.id} />
    case 'vide': return <FormVide id={f.id} />
    case 'echeance': return <Echeance cle={f.cle} />
  }
}

function Menu() {
  const { ouvrir } = useFeuille()
  const actions = [
    ['Saillie', Heart, 'reproduction', { type: 'saillie' }], ['Mise bas', Baby, 'reproduction', { type: 'misebas' }],
    ['Animal', Rabbit, 'autre', { type: 'animal' }], ['Lot', Users, 'autre', { type: 'lot' }],
    ['Soin', Syringe, 'sante', { type: 'soin' }], ['Pesée', Scale, 'hygiene', { type: 'pesee' }],
    ["Achat d'aliment", PackagePlus, 'alimentation', { type: 'mouvement' }], ['Perte ou sortie', Skull, 'autre', { type: 'perte' }],
    ['Tâche', CalendarPlus, 'hygiene', { type: 'tache' }],
  ] as const
  return (
    <>
      <h2 className="text-2xl font-bold tracking-tight">Que voulez-vous noter&nbsp;?</h2>
      <div className="mt-5 grid grid-cols-3 gap-2.5">
        {actions.map(([nom, Icone, cat, cible]) => (
          <button key={nom} type="button" onClick={() => ouvrir(cible)} className="appui flex min-h-27 flex-col items-center justify-center gap-2 rounded-3xl bg-fond p-2 text-center leading-tight font-semibold">
            <span className={`grid size-12 place-items-center rounded-2xl ${CATEGORIES[cat].teinte}`}><Icone size={24} aria-hidden /></span>{nom}
          </button>
        ))}
      </div>
    </>
  )
}

function Echeance({ cle }: { cle: string }) {
  const e = useElevage()
  const { agir } = useActions()
  const { fermer } = useFeuille()
  const traiter = useTraiter()
  const t = e.agenda().find((x) => x.cle === cle)
  if (!t) return <p className="py-6 text-lg">Cette tâche est déjà faite.</p>
  const depart = t.date > e.aujourdhui ? t.date : e.aujourdhui
  const reporter = async (jours: number) => {
    const jusquau = ajouterJours(depart, jours)
    if (await agir(`Reporté au ${dateLongue(jusquau)}`, (w) => w.creer('reports', { id: t.cle, jusquau, ignoree: false }))) fermer()
  }
  const ignorer = async () => {
    // Une tâche à soi se supprime, une échéance calculée se masque.
    if (await agir('Tâche retirée', (w) => (t.type === 'manuelle' ? w.supprimer('taches', t.sourceId) : t.type === 'soin' ? w.supprimer('soins', t.sourceId) : w.creer('reports', { id: t.cle, ignoree: true })))) fermer()
  }
  return (
    <>
      <h2 className="text-2xl font-bold tracking-tight">{t.titre}</h2>
      <p className="mt-1 text-lg text-encre-2">{t.sujet}, {dateLongue(t.date)}{t.conseil ? '' : ` (${dateRelative(t.date, e.aujourdhui).toLowerCase()})`}</p>
      {t.type === 'mise-bas' && <div className="mt-4"><Avis>Une mise bas peut arriver jusqu'à {e.p.toleranceMiseBas} jours avant ou après la date prévue.</Avis></div>}
      <div className="mt-6 space-y-2.5">
        <Bouton onClick={async () => { const r = traiter(t); if (!demandeSaisie(t) && (await r)) fermer() }}>{demandeSaisie(t) ? 'Noter le résultat' : "Terminer aujourd'hui"}</Bouton>
        <div className="flex gap-2.5"><Bouton genre="doux" onClick={() => reporter(1)}>+ 1 jour</Bouton><Bouton genre="doux" onClick={() => reporter(3)}>+ 3 jours</Bouton></div>
        <Bouton genre="doux" onClick={() => telecharger('rappel.ics', versCalendrier([t]), 'text/calendar')}>Ajouter à mon calendrier</Bouton>
        {t.lien && <Link to={t.lien} replace className="grid min-h-12 place-items-center font-semibold text-marque">{t.animalId ? `Voir la fiche de ${t.sujet}` : 'Voir le détail'}</Link>}
        <button type="button" onClick={ignorer} className="min-h-12 w-full font-semibold text-urgence">{t.type === 'manuelle' || t.type === 'soin' ? 'Supprimer cette tâche' : 'Ne pas la faire'}</button>
      </div>
    </>
  )
}
