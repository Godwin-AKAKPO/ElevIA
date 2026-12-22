import type { Categorie } from '../../data/schema'
import { ajouterJours, dateCourte } from '../../domain/dates'
import { Avis, Bouton, CATEGORIES } from '../../ui/base'
import { Case, Choix, Compteur, DateChamp, entierPositif, Formulaire, lireNombre, Nombre, Segments, Texte } from '../../ui/champs'
import { useActions, useElevage, useFeuille } from '../../ui/contexte'
import { AUCUN, datePassee, optionsCible, optionsLogement, ou, separer } from './commun'

const joursOuRien = (v: string) => (v.trim() && !entierPositif(v) ? 'Indiquez un nombre de jours entier.' : null)
const REPETITIONS = [['', 'Une seule fois'], ['1', 'Tous les jours'], ['7', 'Toutes les semaines'], ['14', 'Toutes les 2 semaines'], ['30', 'Tous les 30 jours'], ['90', 'Tous les 90 jours'], ['180', 'Tous les 180 jours'], ['365', 'Tous les ans']] as const

function useForm() {
  const e = useElevage()
  const { agir } = useActions()
  const { fermer } = useFeuille()
  return { e, agir, fermer }
}

export function FormSoin({ cible, produitId }: { cible?: string; produitId?: string }) {
  const { e, agir, fermer } = useForm()
  const produit = e.etat.produits.find((p) => p.id === produitId)
  return (
    <Formulaire
      titre="Noter un soin" cle={`soin:${cible ?? ''}:${produitId ?? ''}`} bouton="Enregistrer le soin" apres={fermer}
      initial={{ type: 'traitement' as string, nom: produit?.nom ?? '', produit: produitId ?? '', cible: cible ?? 'tous:', fait: true as boolean, date: e.aujourdhui, repete: '', attente: String(produit?.attenteJours ?? 0), note: '' }}
      verifier={(v) => ({
        nom: !v.nom.trim() && 'Donnez le nom du vaccin ou du traitement.',
        date: v.fait ? datePassee(v.date, e.aujourdhui) : !v.date && 'Choisissez une date.',
        attente: !entierPositif(v.attente) && "Indiquez un nombre de jours, 0 s'il n'y en a pas.",
      })}
      enregistrer={(v) => {
        const base = { type: v.type as 'vaccin', nom: v.nom.trim(), produitId: ou(v.produit), cible: separer(v.cible) as { type: 'lot'; id: string }, attenteJours: Number(v.attente), repeteJours: v.repete ? Number(v.repete) : undefined, note: ou(v.note.trim()) }
        return agir(v.fait ? 'Soin enregistré' : `Soin prévu le ${dateCourte(v.date)}`, async (w) => {
          await w.creer('soins', { ...base, date: v.date, faitLe: v.fait ? v.date : undefined })
          if (v.fait && v.repete) await w.creer('soins', { ...base, date: ajouterJours(v.date, Number(v.repete)) })
        })
      }}
    >
      {(v, set) => (
        <>
          <Segments nom="type" label="Type" valeur={v.type} changer={(x) => set('type', x)} options={[['traitement', 'Traitement'], ['vaccin', 'Vaccin']]} />
          {e.etat.produits.length > 0 && <Choix nom="produit" label="Produit de ma liste" valeur={v.produit} changer={(x) => set('produit', x)} options={[AUCUN, ...e.etat.produits.map((p) => [p.id, p.nom] as const)]} aide={e.etat.produits.find((p) => p.id === v.produit)?.dose} />}
          <Texte nom="nom" label="Nom" valeur={v.nom} changer={(x) => set('nom', x)} exemple={v.type === 'vaccin' ? 'Nom du vaccin' : 'Nom du traitement'} />
          <Choix nom="cible" label="Pour qui ?" valeur={v.cible} changer={(x) => set('cible', x)} options={[['tous:', "Tout l'élevage"], ...optionsCible(e)]} />
          <Case label="Déjà fait" valeur={v.fait} changer={(x) => set('fait', x)} />
          <DateChamp nom="date" label={v.fait ? 'Fait le' : 'Prévu le'} valeur={v.date} changer={(x) => set('date', x)} max={v.fait ? e.aujourdhui : undefined} />
          <Choix nom="repete" label="Rappel" valeur={v.repete} changer={(x) => set('repete', x)} options={REPETITIONS} />
          <Nombre nom="attente" label="Délai d'attente avant consommation" unite="jours" valeur={v.attente} changer={(x) => set('attente', x)} aide="Écrit sur la notice, ou demandez à votre vétérinaire." />
          <Texte nom="note" label="Note" valeur={v.note} changer={(x) => set('note', x)} exemple="Dose donnée, ordonnance…" />
        </>
      )}
    </Formulaire>
  )
}

export function FormMouvement({ alimentId }: { alimentId?: string }) {
  const { e, agir, fermer } = useForm()
  return (
    <Formulaire
      titre="Mettre le stock à jour" cle={`mouvement:${alimentId ?? ''}`} bouton="Enregistrer" apres={fermer}
      initial={{ aliment: alimentId ?? e.etat.aliments[0]?.id ?? '', type: 'achat' as string, kg: '', date: e.aujourdhui }}
      verifier={(v) => { const n = lireNombre(v.kg); return { date: datePassee(v.date, e.aujourdhui), kg: n === null || n < 0 || (v.type === 'achat' && n === 0) ? 'Indiquez un poids en kilos.' : null } }}
      enregistrer={(v) => agir(v.type === 'achat' ? 'Achat ajouté au stock' : 'Stock recompté', (w) => w.creer('mouvements', { alimentId: v.aliment, type: v.type as 'achat', kg: lireNombre(v.kg)!, date: v.date }))}
    >
      {(v, set) => {
        const s = e.stock(v.aliment)
        return (
          <>
            <Segments nom="type" label="Que notez-vous ?" valeur={v.type} changer={(x) => set('type', x)} options={[['achat', 'Un achat'], ['comptage', 'Un comptage']]} />
            <Choix nom="aliment" label="Aliment" valeur={v.aliment} changer={(x) => set('aliment', x)} options={e.etat.aliments.map((a) => [a.id, a.nom] as const)} />
            <Nombre nom="kg" label={v.type === 'achat' ? 'Quantité achetée' : 'Quantité restante'} unite="kg" valeur={v.kg} changer={(x) => set('kg', x)} aide={v.type === 'comptage' ? "Pesez ce qui reste avant la distribution du jour. Ce chiffre remplace l'estimation." : s ? `Stock estimé avant cet achat : ${Math.round(s.kg)} kg.` : undefined} />
            <DateChamp nom="date" label="Date" valeur={v.date} changer={(x) => set('date', x)} max={e.aujourdhui} />
          </>
        )
      }}
    </Formulaire>
  )
}

export function FormTache({ categorie, titre, repeteJours }: { categorie?: Categorie; titre?: string; repeteJours?: number }) {
  const { e, agir, fermer } = useForm()
  return (
    <Formulaire
      titre="Planifier une tâche" cle={`tache:${categorie ?? ''}:${titre ?? ''}`} bouton="Ajouter la tâche" apres={fermer}
      initial={{ titre: titre ?? '', categorie: (categorie ?? 'hygiene') as string, date: e.aujourdhui, repete: repeteJours ? String(repeteJours) : '', logement: '' }}
      verifier={(v) => ({ titre: !v.titre.trim() && 'Dites ce qu\'il y a à faire.', date: !v.date && 'Choisissez une date.' })}
      enregistrer={(v) => agir('Tâche ajoutée', (w) => w.creer('taches', { titre: v.titre.trim(), categorie: v.categorie as Categorie, date: v.date, repeteJours: v.repete ? Number(v.repete) : undefined, logementId: ou(v.logement), faites: [], terminee: false }))}
    >
      {(v, set) => (
        <>
          <Texte nom="titre" label="Que faut-il faire ?" valeur={v.titre} changer={(x) => set('titre', x)} suggestions={['Nettoyer les cages', 'Désinfecter les cages', 'Nettoyer les abreuvoirs', 'Désinfecter les mangeoires', 'Vérifier les boîtes à nid']} />
          <Choix nom="categorie" label="Type" valeur={v.categorie} changer={(x) => set('categorie', x)} options={(Object.keys(CATEGORIES) as Categorie[]).map((c) => [c, CATEGORIES[c].nom] as const)} />
          <DateChamp nom="date" label="Première fois" valeur={v.date} changer={(x) => set('date', x)} />
          <Choix nom="repete" label="Répéter" valeur={v.repete} changer={(x) => set('repete', x)} options={REPETITIONS} aide={v.repete ? 'La prochaine date part du jour où vous terminez la tâche.' : undefined} />
          <Choix nom="logement" label="Lieu" valeur={v.logement} changer={(x) => set('logement', x)} options={optionsLogement(e)} />
        </>
      )}
    </Formulaire>
  )
}

export function FormLogement({ id }: { id?: string }) {
  const { e, agir, fermer } = useForm()
  const l = e.etat.logements.find((x) => x.id === id)
  return (
    <Formulaire
      titre={l ? `Modifier ${l.nom}` : 'Ajouter un logement'} cle={`logement:${id ?? ''}`} bouton={l ? 'Enregistrer les changements' : 'Ajouter le logement'} apres={fermer}
      initial={{ nom: l?.nom ?? '', type: (l?.type ?? 'engraissement') as string, surface: l ? String(l.surfaceM2).replace('.', ',') : '' }}
      verifier={(v) => ({ nom: !v.nom.trim() && 'Donnez un nom au logement.', surface: !((lireNombre(v.surface) ?? 0) > 0) && 'Indiquez la surface en mètres carrés.' })}
      enregistrer={(v) => {
        const champs = { nom: v.nom.trim(), type: v.type as 'engraissement', surfaceM2: lireNombre(v.surface)! }
        return agir(l ? 'Changements enregistrés' : `${champs.nom} ajouté`, (w) => (l ? w.modifier('logements', l.id, champs) : w.creer('logements', champs)))
      }}
      pied={l && <Bouton genre="danger" onClick={async () => { if (await agir(`${l.nom} supprimé`, (w) => w.supprimer('logements', l.id))) fermer() }}>Supprimer ce logement</Bouton>}
    >
      {(v, set) => {
        const m2 = lireNombre(v.surface) ?? 0
        const max = Math.floor((v.type === 'engraissement' ? m2 * e.p.densiteEngraissement : m2 / e.p.surfaceParReproducteur) + 1e-9)
        return (
          <>
            <Texte nom="nom" label="Nom" valeur={v.nom} changer={(x) => set('nom', x)} exemple="Parc A" />
            <Segments nom="type" label="Pour qui ?" valeur={v.type} changer={(x) => set('type', x)} options={[['engraissement', 'Engraissement'], ['reproducteurs', 'Reproducteurs']]} />
            <Nombre nom="surface" label="Surface totale au sol" unite="m²" valeur={v.surface} changer={(x) => set('surface', x)} aide="Longueur × largeur. Pour des cages, additionnez-les." />
            {m2 > 0 && <Avis>Place pour {max} lapins au maximum, selon vos réglages.</Avis>}
          </>
        )
      }}
    </Formulaire>
  )
}

export function FormProduit({ id }: { id?: string }) {
  const { e, agir, fermer } = useForm()
  const p = e.etat.produits.find((x) => x.id === id)
  return (
    <Formulaire
      titre={p ? `Modifier ${p.nom}` : 'Ajouter un produit'} cle={`produit:${id ?? ''}`} bouton={p ? 'Enregistrer les changements' : 'Ajouter le produit'} apres={fermer}
      initial={{ nom: p?.nom ?? '', role: p?.role ?? '', dose: p?.dose ?? '', frequence: p?.frequence ?? '', attente: String(p?.attenteJours ?? 0) }}
      verifier={(v) => ({ nom: !v.nom.trim() && 'Donnez le nom du produit.', attente: !entierPositif(v.attente) && "Indiquez un nombre de jours, 0 s'il n'y en a pas." })}
      enregistrer={(v) => {
        const champs = { nom: v.nom.trim(), role: v.role.trim(), dose: v.dose.trim(), frequence: v.frequence.trim(), attenteJours: Number(v.attente) }
        return agir(p ? 'Changements enregistrés' : `${champs.nom} ajouté`, (w) => (p ? w.modifier('produits', p.id, champs) : w.creer('produits', champs)))
      }}
      pied={p && <Bouton genre="danger" onClick={async () => { if (await agir(`${p.nom} supprimé`, (w) => w.supprimer('produits', p.id))) fermer() }}>Supprimer ce produit</Bouton>}
    >
      {(v, set) => (
        <>
          <Texte nom="nom" label="Nom du produit" valeur={v.nom} changer={(x) => set('nom', x)} />
          <Texte nom="role" label="À quoi sert-il ?" valeur={v.role} changer={(x) => set('role', x)} />
          <Texte nom="dose" label="Dose" valeur={v.dose} changer={(x) => set('dose', x)} aide="Recopiez la notice ou l'ordonnance." />
          <Texte nom="frequence" label="Fréquence" valeur={v.frequence} changer={(x) => set('frequence', x)} />
          <Nombre nom="attente" label="Délai d'attente avant consommation" unite="jours" valeur={v.attente} changer={(x) => set('attente', x)} />
        </>
      )}
    </Formulaire>
  )
}

export function FormAliment({ id }: { id?: string }) {
  const { e, agir, fermer } = useForm()
  const a = e.etat.aliments.find((x) => x.id === id)
  const utilise = !!a && Object.values(e.reglages?.rations ?? {}).some((r) => r.alimentId === a.id)
  return (
    <Formulaire
      titre={a ? `Modifier ${a.nom}` : 'Ajouter un aliment'} cle={`aliment:${id ?? ''}`} bouton="Enregistrer" apres={fermer} initial={{ nom: a?.nom ?? '' }}
      verifier={(v) => ({ nom: !v.nom.trim() && "Donnez le nom de l'aliment." })}
      enregistrer={(v) => agir('Aliment enregistré', (w) => (a ? w.modifier('aliments', a.id, { nom: v.nom.trim() }) : w.creer('aliments', { nom: v.nom.trim() })))}
      pied={a && (utilise ? <p className="text-center text-encre-2">Pour le supprimer, retirez-le d'abord des rations.</p> : <Bouton genre="danger" onClick={async () => { if (await agir(`${a.nom} supprimé`, (w) => w.supprimer('aliments', a.id))) fermer() }}>Supprimer cet aliment</Bouton>)}
    >
      {(v, set) => <Texte nom="nom" label="Nom" valeur={v.nom} changer={(x) => set('nom', x)} exemple="Granulé, fourrage…" />}
    </Formulaire>
  )
}

export function FormVide({ id }: { id: string }) {
  const { e, agir, fermer } = useForm()
  const l = e.etat.logements.find((x) => x.id === id)
  if (!l) return <p className="py-6 text-lg">Ce logement n'existe plus.</p>
  const n = e.occupation(l).animaux
  return (
    <Formulaire
      titre={`Vide sanitaire, ${l.nom}`} cle={`vide:${id}`} bouton="Commencer le vide sanitaire" apres={fermer} initial={{ debut: e.aujourdhui, jours: '14' }}
      verifier={(v) => ({ debut: !v.debut && 'Choisissez une date.', jours: (joursOuRien(v.jours) ?? Number(v.jours) < 1) && 'Indiquez au moins 1 jour.' })}
      enregistrer={(v) => agir(`${l.nom} au repos jusqu'au ${dateCourte(ajouterJours(v.debut, Number(v.jours)))}`, (w) => w.modifier('logements', l.id, { vide: { debut: v.debut, fin: ajouterJours(v.debut, Number(v.jours)) } }))}
    >
      {(v, set) => (
        <>
          <p className="text-encre-2">Nettoyez, désinfectez, puis laissez le logement vide pour couper le cycle des microbes.</p>
          {n > 0 && <Avis ton="urgent">{l.nom} contient encore {n} lapins. Déplacez-les d'abord.</Avis>}
          <DateChamp nom="debut" label="Début" valeur={v.debut} changer={(x) => set('debut', x)} />
          <Compteur nom="jours" label="Durée en jours" valeur={v.jours} changer={(x) => set('jours', x)} aide="Durée indicative, à adapter avec votre vétérinaire." />
        </>
      )}
    </Formulaire>
  )
}
