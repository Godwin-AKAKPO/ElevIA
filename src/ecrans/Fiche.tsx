import { Pencil } from 'lucide-react'
import type { ReactNode } from 'react'
import { useParams } from 'react-router'
import type { Cycle } from '../data/schema'
import { age, dateCourte, dateLongue, joursEntre } from '../domain/dates'
import { gestation, gestationEnCours } from '../domain/reproduction'
import { STADES } from '../domain/species/lapin'
import { Anneau } from '../ui/Anneau'
import { Avis, Bouton, BoutonLien, Carte, Donnee, nombre, Page, pluriel, Section, Statuts, Vide } from '../ui/base'
import { useActions, useElevage, useFeuille } from '../ui/contexte'
import { CourbePoids } from '../ui/graphiques'
import { Portrait, ROBES } from '../ui/Lapin'
import { ListeTaches } from '../ui/LigneTache'

interface Evenement { cle: string; date: string; texte: string; detail?: ReactNode; point: string }
const Frise = ({ evenements }: { evenements: Evenement[] }) => (
  <ol className="rounded-3xl bg-surface px-5 py-2">
    {[...evenements].sort((a, b) => b.date.localeCompare(a.date)).map((x) => (
      <li key={x.cle} className="group relative py-3 pl-7">
        <span className={`absolute top-5 left-0 size-3 rounded-full ${x.point}`} />
        <span className="absolute top-9 bottom-[-0.75rem] left-[5px] w-0.5 bg-ligne group-last:hidden" />
        <span className="block font-semibold">{x.texte}</span><span className="block text-encre-2">{dateCourte(x.date)}{x.detail && <>, {x.detail}</>}</span>
      </li>
    ))}
  </ol>
)
const REPRO = 'bg-reproduction', SANTE = 'bg-sante', NEUTRE = 'bg-encre-2'

export function FicheAnimal() {
  const { id = '' } = useParams()
  const e = useElevage()
  const { ouvrir } = useFeuille()
  const { agir } = useActions()
  const a = e.animal(id)
  if (!a) return <Page titre="Animal" retour="/animaux"><Vide titre="Fiche introuvable">Cet animal a été supprimé.</Vide></Page>
  const cycles = e.cyclesDe(id)
  const enCours = cycles.find((c) => gestationEnCours(c, e.aujourdhui))
  const taches = e.agenda().filter((t) => t.animalId === id || (t.type === 'soin' && t.sujet === a.nom))
  const soins = e.etat.soins.filter((s) => s.faitLe && (s.cible.type === 'tous' ? s.faitLe >= a.arrivee : s.cible.id === id))
  const pesees = e.pesees(id)
  const attente = e.attente('animal', id)
  const portees = cycles.filter((c) => c.miseBas)
  const saillies = e.etat.cycles.filter((c) => c.maleId === id)
  const actif = a.statut === 'actif'
  const evenements: Evenement[] = [
    { cle: 'arrivee', date: a.arrivee, texte: "Entrée dans l'élevage", point: NEUTRE },
    ...cycles.flatMap((c): Evenement[] => [
      { cle: `${c.id}s`, date: c.saillie, texte: 'Saillie', detail: c.maleId ? `avec ${e.nomAnimal(c.maleId)}` : undefined, point: REPRO },
      ...(c.palpation ? [{ cle: `${c.id}p`, date: c.palpation.date, texte: c.palpation.positive ? 'Palpation : gestante' : 'Palpation : non gestante', point: REPRO }] : []),
      ...(c.echecLe ? [{ cle: `${c.id}e`, date: c.echecLe, texte: 'Saillie sans naissance', point: NEUTRE }] : []),
      ...(c.miseBas ? [{ cle: `${c.id}m`, date: c.miseBas.date, texte: `Mise bas : ${pluriel(c.miseBas.vivants, 'vivant')}`, detail: c.miseBas.morts ? pluriel(c.miseBas.morts, 'mort-né') : undefined, point: REPRO }] : []),
      ...(c.sevrage ? [{ cle: `${c.id}w`, date: c.sevrage.date, texte: `Sevrage : ${pluriel(c.sevrage.sevres, 'petit')}`, point: REPRO }] : []),
    ]),
    ...soins.map((s) => ({ cle: s.id, date: s.faitLe!, texte: `${s.type === 'vaccin' ? 'Vaccin' : 'Traitement'} : ${s.nom}`, point: SANTE })),
    ...(a.sortieLe ? [{ cle: 'sortie', date: a.sortieLe, texte: { mort: 'Mort', vendu: 'Vente, abattage', reforme: 'Réforme', actif: '' }[a.statut], point: NEUTRE }] : []),
  ]
  return (
    <Page titre="" retour="/animaux" action={<button type="button" onClick={() => ouvrir({ type: 'animal', id })} aria-label="Modifier" className="appui grid size-12 place-items-center rounded-full bg-surface"><Pencil size={20} aria-hidden /></button>}>
      <div className="flex items-center gap-4">
        <span style={{ viewTransitionName: `portrait-${id}` }}><Portrait robe={a.robe} taille={92} /></span>
        <div className="min-w-0"><h1 className="text-4xl leading-tight font-bold tracking-tight wrap-break-word">{a.nom}</h1><p className="mb-1.5 text-encre-2">{a.sexe === 'F' ? 'Femelle' : 'Mâle'}{a.naissance && `, ${age(a.naissance, a.sortieLe ?? e.aujourdhui)}`}</p><Statuts animal={a} /></div>
      </div>
      {attente && <div className="mt-5"><Avis ton="urgent">Délai d'attente jusqu'au {dateCourte(attente)} : ne pas consommer ni vendre pour la viande avant.</Avis></div>}
      {actif && enCours && (() => {
        const g = gestation(enCours.saillie, e.aujourdhui, e.p)
        return <Carte className="mt-5 flex items-center gap-4"><Anneau {...g} /><p><span className="block text-lg font-semibold">{enCours.palpation ? 'Gestation confirmée' : 'Gestation à confirmer'}</span><span className="text-encre-2">Mise bas {dateLongue(g.miseBasPrevue)}, entre le {dateCourte(g.auPlusTot)} et le {dateCourte(g.auPlusTard)}</span></p></Carte>
      })()}
      {actif && <div className="mt-4 grid grid-cols-2 gap-2.5">{a.sexe === 'F' && (enCours ? <Bouton onClick={() => ouvrir({ type: 'misebas', cycleId: enCours.id })}>Mise bas</Bouton> : <Bouton onClick={() => ouvrir({ type: 'saillie', femelleId: id })}>Saillie</Bouton>)}<Bouton genre="doux" onClick={() => ouvrir({ type: 'soin', cible: `animal:${id}` })}>Soin</Bouton><Bouton genre="doux" onClick={() => ouvrir({ type: 'pesee', cible: { type: 'animal', id } })}>Pesée</Bouton><Bouton genre="doux" onClick={() => ouvrir({ type: 'perte', cible: `animal:${id}` })}>Sortie</Bouton></div>}
      {!actif && <div className="mt-4"><Bouton genre="doux" onClick={() => agir(`${a.nom} est de retour`, (w) => w.modifier('animaux', id, { statut: 'actif', sortieLe: undefined }))}>Remettre dans l'élevage</Bouton></div>}
      {taches.length > 0 && <Section titre="À venir"><ListeTaches taches={taches} dates /></Section>}
      <Section titre="Fiche"><Carte className="py-2!"><dl className="divide-y divide-ligne">
        {a.sexe === 'F' && portees.length > 0 && <Donnee nom="Portées">{portees.length}, soit {nombre(portees.reduce((s, c) => s + c.miseBas!.vivants, 0) / portees.length, 1)} nés vivants en moyenne</Donnee>}
        {a.sexe === 'M' && <Donnee nom="Saillies notées">{saillies.length}</Donnee>}
        <Donnee nom="Race">{a.race || 'Non précisée'}</Donnee><Donnee nom="Couleur">{ROBES[a.robe].nom}</Donnee>
        <Donnee nom="Logement">{e.etat.logements.find((l) => l.id === a.logementId)?.nom ?? 'Non précisé'}</Donnee>
        {(a.mereId || a.pereId) && <Donnee nom="Parents">{[a.mereId, a.pereId].filter(Boolean).map((x) => e.nomAnimal(x)).join(' et ')}</Donnee>}
        {pesees.length > 0 && <Donnee nom="Dernier poids">{nombre(pesees.at(-1)!.grammes / 1000, 2)} kg</Donnee>}
        {a.note && <Donnee nom="Note">{a.note}</Donnee>}
      </dl></Carte></Section>
      {pesees.length > 1 && <Section titre="Poids"><CourbePoids pesees={pesees} /></Section>}
      <Section titre="Historique"><Frise evenements={evenements} /></Section>
      {cycles[0] && <Correction cycle={cycles[0]} />}
    </Page>
  )
}

/** Efface la dernière étape saisie, pour rattraper une erreur même après le message « Annuler ». */
function Correction({ cycle: c }: { cycle: Cycle }) {
  const e = useElevage()
  const { agir } = useActions()
  const lot = c.sevrage?.lotId ? e.etat.lots.find((l) => l.id === c.sevrage!.lotId) : undefined
  const lotUtilise = !!lot && (e.pesees(lot.id).length > 0 || e.etat.pertes.some((x) => x.cible.id === lot.id))
  const etape = c.sevrage ? 'le sevrage' : c.nidRetireLe ? 'le retrait du nid' : c.miseBas ? 'la mise bas' : c.echecLe ? "la fin sans naissance" : c.nidPoseLe && !c.miseBas ? 'la pose du nid' : c.palpation ? 'la palpation' : 'la saillie'
  if (lotUtilise) return null
  const effacer = () => agir(`Effacé : ${etape}`, async (w) => {
    if (c.sevrage) { await w.modifier('cycles', c.id, { sevrage: undefined }); if (lot) await w.supprimer('lots', lot.id) }
    else if (c.nidRetireLe) await w.modifier('cycles', c.id, { nidRetireLe: undefined })
    else if (c.miseBas) { await w.modifier('cycles', c.id, { miseBas: undefined }); for (const x of e.etat.pertes) if (x.cible.id === c.id) await w.supprimer('pertes', x.id) }
    else if (c.echecLe) await w.modifier('cycles', c.id, { echecLe: undefined })
    else if (c.nidPoseLe) await w.modifier('cycles', c.id, { nidPoseLe: undefined })
    else if (c.palpation) await w.modifier('cycles', c.id, { palpation: undefined })
    else await w.supprimer('cycles', c.id)
  })
  return <p className="mt-4 px-1 text-encre-2">Une erreur&nbsp;? <BoutonLien onClick={effacer}>Effacer {etape}</BoutonLien></p>
}

export function FicheLot() {
  const { id = '' } = useParams()
  const e = useElevage()
  const { ouvrir } = useFeuille()
  const l = e.etat.lots.find((x) => x.id === id)
  if (!l) return <Page titre="Lot" retour="/animaux"><Vide titre="Fiche introuvable">Ce lot a été supprimé.</Vide></Page>
  const n = e.effectifLot(l)
  const stade = e.stadeLot(l)
  const attente = e.attente('lot', id)
  const pesees = e.pesees(id)
  const gain = e.croissance(id)
  const morts = e.pertes(id, e.aujourdhui, 'mort')
  const soins = e.etat.soins.filter((s) => s.faitLe && (s.cible.type === 'tous' ? s.faitLe >= l.debut : s.cible.id === id))
  const taches = e.agenda().filter((t) => t.type === 'soin' && t.sujet === l.nom)
  const evenements: Evenement[] = [
    { cle: 'debut', date: l.debut, texte: `Début du lot : ${pluriel(l.effectif, 'lapin')}`, point: NEUTRE },
    ...e.etat.pertes.filter((x) => x.cible.id === id).map((x) => ({ cle: x.id, date: x.date, texte: x.type === 'mort' ? pluriel(x.nombre, 'mort') : `Vente, abattage : ${pluriel(x.nombre, 'lapin')}`, detail: x.motif, point: x.type === 'mort' ? 'bg-urgence' : NEUTRE })),
    ...soins.map((s) => ({ cle: s.id, date: s.faitLe!, texte: `${s.type === 'vaccin' ? 'Vaccin' : 'Traitement'} : ${s.nom}`, point: SANTE })),
  ]
  return (
    <Page titre={l.nom} retour="/animaux" action={<button type="button" onClick={() => ouvrir({ type: 'lot', id })} aria-label="Modifier" className="appui grid size-12 place-items-center rounded-full bg-surface"><Pencil size={20} aria-hidden /></button>}>
      <p className="mt-2"><span className="font-titre text-6xl font-bold tracking-tight text-marque">{n}</span> <span className="text-xl font-semibold">{n > 1 ? 'lapins' : 'lapin'}</span></p>
      <p className="text-encre-2">Nés vers le {dateCourte(l.naissance)}, {age(l.naissance, e.aujourdhui)}. {STADES[stade].nom}.</p>
      {attente && <div className="mt-4"><Avis ton="urgent">Délai d'attente jusqu'au {dateCourte(attente)} : ne pas consommer ni vendre pour la viande avant.</Avis></div>}
      {n > 0 && <div className="mt-4 grid grid-cols-3 gap-2.5"><Bouton onClick={() => ouvrir({ type: 'pesee', cible: { type: 'lot', id } })}>Pesée</Bouton><Bouton genre="doux" onClick={() => ouvrir({ type: 'soin', cible: `lot:${id}` })}>Soin</Bouton><Bouton genre="doux" onClick={() => ouvrir({ type: 'perte', cible: `lot:${id}` })}>Sortie</Bouton></div>}
      {taches.length > 0 && <Section titre="À venir"><ListeTaches taches={taches} dates /></Section>}
      <Section titre="Croissance">{pesees.length > 1 ? <CourbePoids pesees={pesees} gain={gain} /> : <Vide titre={pesees.length ? `${pesees[0]!.grammes} g à la première pesée` : 'Aucune pesée'}>{pesees.length ? 'Une deuxième pesée permettra de calculer la croissance.' : 'Pesez quelques lapins : deux pesées suffisent pour voir la courbe.'}</Vide>}</Section>
      <Section titre="Fiche"><Carte className="py-2!"><dl className="divide-y divide-ligne">
        <Donnee nom="Mortalité">{nombre((morts / l.effectif) * 100, 1)} %, soit {pluriel(morts, 'mort')} sur {l.effectif}</Donnee>
        <Donnee nom="Ration du jour">{nombre((n * e.ration(stade).grammes) / 1000, 1)} kg</Donnee>
        <Donnee nom="Logement">{e.etat.logements.find((x) => x.id === l.logementId)?.nom ?? 'Non précisé'}</Donnee>
        <Donnee nom="Race">{l.race || 'Non précisée'}</Donnee><Donnee nom="Objectif">{l.objectif === 'engraissement' ? 'Engraissement' : 'Reproduction'}</Donnee>
        <Donnee nom="Durée">{pluriel(joursEntre(l.debut, e.aujourdhui), 'jour')}</Donnee>
      </dl></Carte></Section>
      <Section titre="Historique"><Frise evenements={evenements} /></Section>
    </Page>
  )
}
