import { useNavigate } from 'react-router'
import type { Robe } from '../../data/schema'
import { ajouterJours, dateCourte } from '../../domain/dates'
import { Avis, Bouton, pluriel, Vide } from '../../ui/base'
import { Choix, Compteur, DateChamp, entierPositif, Formulaire, lireNombre, Nombre, Segments, Texte } from '../../ui/champs'
import { useActions, useElevage, useFeuille } from '../../ui/contexte'
import { Portrait, ROBES } from '../../ui/Lapin'
import { AUCUN, datePassee, optionsCible, optionsLogement, ou, separer } from './commun'

const RACES = ['Géant des Flandres', 'Néo-Zélandais', 'Californien', 'Fauve de Bourgogne', 'Papillon', 'Alaska', 'Race locale', 'Croisé']

export function FormAnimal({ id }: { id?: string }) {
  const e = useElevage()
  const { agir } = useActions()
  const { fermer } = useFeuille()
  const naviguer = useNavigate()
  const a = e.animal(id)
  const parents = (sexe: 'F' | 'M') => [AUCUN, ...e.etat.animaux.filter((x) => x.sexe === sexe && x.id !== id).map((x) => [x.id, x.nom] as const)]
  const aDesCycles = !!a && e.etat.cycles.some((c) => c.femelleId === a.id || c.maleId === a.id)
  return (
    <Formulaire
      titre={a ? `Modifier ${a.nom}` : 'Ajouter un reproducteur'} cle={`animal:${id ?? ''}`} bouton={a ? 'Enregistrer les changements' : "Ajouter l'animal"} apres={fermer}
      initial={{
        nom: a?.nom ?? '', sexe: (a?.sexe ?? 'F') as string, race: a?.race ?? '', robe: (a?.robe ?? 'gris') as string, naissance: a?.naissance ?? '', arrivee: a?.arrivee ?? e.aujourdhui,
        logement: a?.logementId ?? e.etat.logements.find((l) => l.type === 'reproducteurs')?.id ?? '', pere: a?.pereId ?? '', mere: a?.mereId ?? '', note: a?.note ?? '',
      }}
      verifier={(v) => ({
        nom: !v.nom.trim() ? 'Donnez un nom ou un numéro.' : e.actifs.some((x) => x.id !== id && x.nom.toLowerCase() === v.nom.trim().toLowerCase()) && 'Un autre animal porte déjà ce nom.',
        naissance: v.naissance && datePassee(v.naissance, e.aujourdhui),
        arrivee: datePassee(v.arrivee, e.aujourdhui) ?? (v.naissance && v.arrivee < v.naissance && "L'arrivée ne peut pas précéder la naissance."),
      })}
      enregistrer={(v) => {
        const champs = {
          nom: v.nom.trim(), sexe: v.sexe as 'F' | 'M', race: v.race.trim(), robe: v.robe as Robe, naissance: ou(v.naissance), arrivee: v.arrivee,
          logementId: ou(v.logement), pereId: ou(v.pere), mereId: ou(v.mere), note: ou(v.note.trim()),
        }
        return agir(a ? 'Changements enregistrés' : `${champs.nom} fait partie de l'élevage`, (w) => (a ? w.modifier('animaux', a.id, champs) : w.creer('animaux', { ...champs, statut: 'actif' })))
      }}
      pied={a && (
        <Bouton genre="danger" onClick={async () => {
          if (await agir(`${a.nom} supprimé`, async (w) => {
            await w.supprimer('animaux', a.id)
            for (const c of e.cyclesDe(a.id)) await w.supprimer('cycles', c.id)
          })) naviguer('/animaux', { replace: true })
        }}>{aDesCycles ? 'Supprimer avec tout son historique' : 'Supprimer cette fiche'}</Bouton>
      )}
    >
      {(v, set) => (
        <>
          <Texte nom="nom" label="Nom ou numéro" valeur={v.nom} changer={(x) => set('nom', x)} exemple="Noisette, ou F-012" />
          {aDesCycles ? null : <Segments nom="sexe" label="Sexe" valeur={v.sexe} changer={(x) => set('sexe', x)} options={[['F', 'Femelle'], ['M', 'Mâle']]} />}
          <fieldset>
            <legend className="mb-1.5 font-semibold">Couleur</legend>
            <div className="grid grid-cols-6 gap-1.5">
              {(Object.keys(ROBES) as Robe[]).map((r) => (
                <label key={r} className="grid cursor-pointer justify-items-center rounded-2xl p-1 text-xs has-checked:bg-marque-doux has-checked:font-bold has-checked:text-marque has-focus-visible:outline-3 has-focus-visible:outline-sante">
                  <input type="radio" name="robe" checked={v.robe === r} onChange={() => set('robe', r)} className="sr-only" /><Portrait robe={r} taille={42} /><span className="mt-1">{ROBES[r].nom}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <Texte nom="race" label="Race" valeur={v.race} changer={(x) => set('race', x)} suggestions={RACES} />
          <DateChamp nom="naissance" label="Date de naissance" valeur={v.naissance} changer={(x) => set('naissance', x)} max={e.aujourdhui} aide="Même approximative : elle sert à savoir quand commencer la reproduction." />
          <DateChamp nom="arrivee" label="Dans l'élevage depuis" valeur={v.arrivee} changer={(x) => set('arrivee', x)} max={e.aujourdhui} />
          <Choix nom="logement" label="Logement" valeur={v.logement} changer={(x) => set('logement', x)} options={optionsLogement(e)} />
          <Choix nom="mere" label="Mère" valeur={v.mere} changer={(x) => set('mere', x)} options={parents('F')} />
          <Choix nom="pere" label="Père" valeur={v.pere} changer={(x) => set('pere', x)} options={parents('M')} aide="Connaître les parents évite de croiser des animaux apparentés." />
          <Texte nom="note" label="Note" valeur={v.note} changer={(x) => set('note', x)} />
        </>
      )}
    </Formulaire>
  )
}

export function FormLot({ id }: { id?: string }) {
  const e = useElevage()
  const { agir } = useActions()
  const { fermer } = useFeuille()
  const naviguer = useNavigate()
  const l = e.etat.lots.find((x) => x.id === id)
  return (
    <Formulaire
      titre={l ? `Modifier ${l.nom}` : 'Ajouter un lot'} cle={`lot:${id ?? ''}`} bouton={l ? 'Enregistrer les changements' : 'Ajouter le lot'} apres={fermer}
      initial={{
        nom: l?.nom ?? '', effectif: l ? String(l.effectif) : '', debut: l?.debut ?? e.aujourdhui, naissance: l?.naissance ?? ajouterJours(e.aujourdhui, -e.p.sevrageApresMiseBas), race: l?.race ?? '',
        sexe: (l?.sexe ?? 'mixte') as string, objectif: (l?.objectif ?? 'engraissement') as string, logement: l?.logementId ?? e.etat.logements.find((x) => x.type === 'engraissement' && !x.vide)?.id ?? '',
      }}
      verifier={(v) => ({
        nom: !v.nom.trim() && 'Donnez un nom au lot.', debut: datePassee(v.debut, e.aujourdhui),
        naissance: datePassee(v.naissance, e.aujourdhui) ?? (v.naissance > v.debut && "La naissance doit précéder l'entrée du lot."),
        effectif: !entierPositif(v.effectif) || Number(v.effectif) < 1 ? 'Indiquez combien de lapins compte le lot.' : l && Number(v.effectif) < e.pertes(l.id, e.aujourdhui) && 'Ce nombre est inférieur aux pertes et sorties déjà notées.',
      })}
      enregistrer={(v) => {
        const champs = { nom: v.nom.trim(), effectif: Number(v.effectif), debut: v.debut, naissance: v.naissance, race: v.race.trim(), sexe: v.sexe as 'mixte', objectif: v.objectif as 'engraissement', logementId: ou(v.logement) }
        return agir(l ? 'Changements enregistrés' : `${champs.nom} ajouté`, (w) => (l ? w.modifier('lots', l.id, champs) : w.creer('lots', champs)))
      }}
      pied={l && <Bouton genre="danger" onClick={async () => { if (await agir(`${l.nom} supprimé`, (w) => w.supprimer('lots', l.id))) naviguer('/animaux', { replace: true }) }}>Supprimer ce lot</Bouton>}
    >
      {(v, set) => (
        <>
          <Texte nom="nom" label="Nom du lot" valeur={v.nom} changer={(x) => set('nom', x)} exemple="Lot de janvier" />
          <Compteur nom="effectif" label="Nombre au départ" valeur={v.effectif} changer={(x) => set('effectif', x)} />
          <DateChamp nom="debut" label="Début du lot" valeur={v.debut} changer={(x) => set('debut', x)} max={e.aujourdhui} />
          <DateChamp nom="naissance" label="Nés vers le" valeur={v.naissance} changer={(x) => set('naissance', x)} max={e.aujourdhui} aide="L'âge décide de la ration : démarrage, croissance ou finition." />
          <Choix nom="logement" label="Logement" valeur={v.logement} changer={(x) => set('logement', x)} options={optionsLogement(e)} />
          <Segments nom="objectif" label="Objectif" valeur={v.objectif} changer={(x) => set('objectif', x)} options={[['engraissement', 'Engraissement'], ['reproduction', 'Reproduction']]} />
          <Segments nom="sexe" label="Sexe" valeur={v.sexe} changer={(x) => set('sexe', x)} options={[['mixte', 'Mixte'], ['F', 'Femelles'], ['M', 'Mâles']]} />
          <Texte nom="race" label="Race" valeur={v.race} changer={(x) => set('race', x)} suggestions={RACES} />
        </>
      )}
    </Formulaire>
  )
}

const rienASuivre = (ouvrir: ReturnType<typeof useFeuille>['ouvrir']) => (
  <Vide titre="Aucun animal pour l'instant" bouton={<Bouton onClick={() => ouvrir({ type: 'animal' })}>Ajouter un animal</Bouton>}>Ajoutez un reproducteur ou un lot, puis revenez ici.</Vide>
)

export function FormPesee({ cible }: { cible?: { type: 'animal' | 'lot'; id: string } }) {
  const e = useElevage()
  const { agir } = useActions()
  const { fermer, ouvrir } = useFeuille()
  const options = optionsCible(e)
  if (!options.length) return rienASuivre(ouvrir)
  const voulue = cible && `${cible.type}:${cible.id}`
  return (
    <Formulaire
      titre="Noter une pesée" cle={`pesee:${voulue ?? ''}`} bouton="Enregistrer la pesée" apres={fermer}
      initial={{ cible: options.some(([v]) => v === voulue) ? voulue! : options[0]![0] as string, poids: '', date: e.aujourdhui }}
      verifier={(v) => { const g = lireNombre(v.poids); return { date: datePassee(v.date, e.aujourdhui), poids: !g || g <= 0 ? 'Indiquez le poids en grammes.' : g < 20 ? 'Ce poids semble être en kilos. Indiquez-le en grammes.' : g > 12000 && 'Ce poids semble trop élevé pour un lapin.' } }}
      enregistrer={(v) => agir('Pesée enregistrée', (w) => w.creer('pesees', { cible: separer(v.cible) as { type: 'lot'; id: string }, date: v.date, grammes: lireNombre(v.poids)! }))}
    >
      {(v, set) => {
        const { type, id } = separer(v.cible)
        const derniere = e.pesees(id).at(-1)
        return (
          <>
            <Choix nom="cible" label="Qui pesez-vous ?" valeur={v.cible} changer={(x) => set('cible', x)} options={options} />
            <Nombre nom="poids" label={type === 'lot' ? 'Poids moyen par lapin' : 'Poids'} unite="g" valeur={v.poids} changer={(x) => set('poids', x)} aide={type === 'lot' ? 'Pesez-en 5 à 10, puis divisez le total par leur nombre.' : undefined} />
            {derniere && <p className="text-encre-2">Dernière pesée : {derniere.grammes} g, le {dateCourte(derniere.date)}.</p>}
            <DateChamp nom="date" label="Date" valeur={v.date} changer={(x) => set('date', x)} max={e.aujourdhui} />
          </>
        )
      }}
    </Formulaire>
  )
}

export function FormPerte({ cible }: { cible?: string }) {
  const e = useElevage()
  const { agir } = useActions()
  const { fermer, ouvrir } = useFeuille()
  const portees = e.etat.cycles.filter((c) => e.petitsSousLaMere(c) > 0).map((c) => [`portee:${c.id}`, `Petits de ${e.nomAnimal(c.femelleId)} (${e.petitsSousLaMere(c)})`] as const)
  const options = [...portees, ...optionsCible(e)]
  if (!options.length) return rienASuivre(ouvrir)
  const restants = (v: string) => { const { type, id } = separer(v); return type === 'lot' ? e.effectifLot(e.etat.lots.find((l) => l.id === id)!) : type === 'portee' ? e.petitsSousLaMere(e.etat.cycles.find((c) => c.id === id)!) : 1 }
  return (
    <Formulaire
      titre="Noter une perte ou une sortie" cle={`perte:${cible ?? ''}`} bouton="Enregistrer" apres={fermer}
      initial={{ cible: options.some(([v]) => v === cible) ? cible! : options[0]![0] as string, type: 'mort' as string, nombre: '1', date: e.aujourdhui, motif: '' }}
      verifier={(v) => ({
        date: datePassee(v.date, e.aujourdhui),
        nombre: !v.cible.startsWith('animal') && (!entierPositif(v.nombre) || Number(v.nombre) < 1 ? 'Indiquez un nombre.' : Number(v.nombre) > restants(v.cible) && `Il n'en reste que ${restants(v.cible)}.`),
      })}
      enregistrer={(v) => {
        const { type, id } = separer(v.cible)
        if (type === 'animal') {
          const statut = v.type === 'mort' ? 'mort' : v.type === 'reforme' ? 'reforme' : 'vendu'
          const note = [e.animal(id)?.note, v.motif.trim()].filter(Boolean).join(' · ')
          return agir(`${e.nomAnimal(id)} a quitté l'élevage`, (w) => w.modifier('animaux', id, { statut, sortieLe: v.date, note: ou(note) }))
        }
        const n = Number(v.nombre)
        return agir(v.type === 'mort' ? pluriel(n, 'mort notée', 'morts notées') : pluriel(n, 'sortie notée', 'sorties notées'), (w) => w.creer('pertes', { cible: { type: type as 'lot', id }, type: v.type === 'mort' ? 'mort' : 'sortie', date: v.date, nombre: n, motif: ou(v.motif.trim()) }))
      }}
    >
      {(v, set) => {
        const { type, id } = separer(v.cible)
        const fin = type === 'portee' ? null : e.attente(type as 'animal' | 'lot', id)
        const options2 = type === 'animal' ? [['mort', 'Mort'], ['vendu', 'Vente, abattage'], ['reforme', 'Réforme']] as const : [['mort', 'Mort'], ['vendu', 'Vente, abattage']] as const
        return (
          <>
            <Choix nom="cible" label="Qui est concerné ?" valeur={v.cible} changer={(x) => set('cible', x)} options={options} />
            <Segments nom="type" label="Que s'est-il passé ?" valeur={v.type} changer={(x) => set('type', x)} options={options2} />
            {type !== 'animal' && <Compteur nom="nombre" label="Combien ?" valeur={v.nombre} changer={(x) => set('nombre', x)} aide={`${restants(v.cible)} présents aujourd'hui.`} />}
            {v.type !== 'mort' && fin && <Avis ton="urgent">Délai d'attente après traitement jusqu'au {dateCourte(fin)}. Ne pas consommer ni vendre pour la viande avant.</Avis>}
            <DateChamp nom="date" label="Date" valeur={v.date} changer={(x) => set('date', x)} max={e.aujourdhui} />
            <Texte nom="motif" label={v.type === 'mort' ? 'Cause, si vous la connaissez' : 'Précision'} valeur={v.motif} changer={(x) => set('motif', x)} suggestions={v.type === 'mort' ? ['Diarrhée', 'Écrasé', 'Froid', 'Chaleur', 'Blessure', 'Inconnue'] : undefined} />
          </>
        )
      }}
    </Formulaire>
  )
}
