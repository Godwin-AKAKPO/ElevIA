import { Check, Plus } from 'lucide-react'
import { useState } from 'react'
import { dateCourte, joursEntre } from '../domain/dates'
import { STADES, type Stade } from '../domain/species/lapin'
import { Avis, Bouton, BoutonLien, Carte, LigneLien, Liste, nombre, Page, pluriel, Section, Vide } from '../ui/base'
import { lireNombre } from '../ui/champs'
import { useActions, useElevage, useFeuille, type Feuille } from '../ui/contexte'
import { ListeTaches } from '../ui/LigneTache'

function Ajouter({ feuille, nom }: { feuille: Feuille; nom: string }) {
  const { ouvrir } = useFeuille()
  return <button type="button" onClick={() => ouvrir(feuille)} aria-label={nom} className="appui grid size-12 place-items-center rounded-full bg-marque-doux text-marque"><Plus aria-hidden /></button>
}

export function Alimentation() {
  const e = useElevage()
  const { ouvrir } = useFeuille()
  const { agir } = useActions()
  const n = e.effectifParStade()
  const total = e.etat.aliments.reduce((s, a) => s + e.rationKg(a.id), 0)
  const mouvements = [...e.etat.mouvements].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt).slice(0, 8)
  const changer = (s: Stade, champs: Partial<{ alimentId: string; grammes: number }>) => agir('Ration modifiée', (w) => w.modifier('reglages', 'reglages', { rations: { ...e.reglages!.rations, [s]: { ...e.ration(s), ...champs } } }))
  return (
    <Page titre="Alimentation" retour="/plus" action={<Ajouter feuille={{ type: 'aliment' }} nom="Ajouter un aliment" />}>
      <p className="mt-2"><span className="font-titre text-6xl font-bold tracking-tight text-alimentation">{nombre(total, 1)}</span> <span className="text-xl font-semibold">kg à donner aujourd'hui</span></p>
      <Section titre="Stock">
        <ul className="grid gap-3 md:grid-cols-2">
          {e.etat.aliments.map((a) => {
            const s = e.stock(a.id)
            const bas = !!s && s.jours !== null && s.jours <= 7
            return (
              <li key={a.id}><Carte>
                <div className="flex items-start justify-between gap-2"><h3 className="text-lg font-bold">{a.nom}</h3><BoutonLien onClick={() => ouvrir({ type: 'aliment', id: a.id })}>Modifier</BoutonLien></div>
                {s ? (
                  <><p className="mt-1"><span className={`font-titre text-4xl font-bold tracking-tight ${bas ? 'text-urgence' : ''}`}>{s.jours ?? '–'}</span> <span className="font-semibold">{s.jours === null ? "aucun animal n'en mange" : s.jours > 1 ? 'jours de stock' : 'jour de stock'}</span></p>
                    <p className="text-encre-2">Environ {nombre(s.kg, 1)} kg, à raison de {nombre(s.parJour, 1)} kg par jour. Estimé depuis le {dateCourte(s.depuis)}.</p></>
                ) : <p className="mt-1 text-encre-2">Notez un achat ou pesez ce qu'il reste pour suivre le stock.</p>}
                <div className="mt-4"><Bouton genre="doux" onClick={() => ouvrir({ type: 'mouvement', alimentId: a.id })}>Mettre à jour</Bouton></div>
              </Carte></li>
            )
          })}
        </ul>
      </Section>
      <Section titre="Rations par jour">
        <Liste>
          {(Object.keys(STADES) as Stade[]).map((s) => {
            const r = e.ration(s)
            return (
              <li key={s} className="p-4">
                <div className="flex items-baseline justify-between gap-3"><span className="text-lg font-semibold">{STADES[s].nom}</span><span className="shrink-0 text-encre-2">{pluriel(n[s], 'lapin')}</span></div>
                <div className="mt-2 grid grid-cols-[6.5rem_1fr] gap-2">
                  <label className="relative"><span className="sr-only">Grammes par jour, {STADES[s].nom}</span>
                    <input key={r.grammes} type="text" inputMode="numeric" defaultValue={r.grammes} onBlur={(x) => { const g = lireNombre(x.target.value); if (g === null || g < 0 || g > 2000) x.target.value = String(r.grammes); else if (g !== r.grammes) void changer(s, { grammes: g }) }} onKeyDown={(x) => x.key === 'Enter' && x.currentTarget.blur()} className="min-h-12 w-full rounded-xl bg-surface-2 pr-9 pl-4 font-semibold" />
                    <span className="pointer-events-none absolute top-3 right-4 text-encre-2">g</span></label>
                  <label><span className="sr-only">Aliment, {STADES[s].nom}</span><select value={r.alimentId} onChange={(x) => changer(s, { alimentId: x.target.value })} className="min-h-12 w-full min-w-0 appearance-none rounded-xl bg-surface-2 px-4">{e.etat.aliments.map((a) => <option key={a.id} value={a.id}>{a.nom}</option>)}</select></label>
                </div>
              </li>
            )
          })}
        </Liste>
        <p className="mt-2 px-1 text-encre-2">Quantités indicatives, à valider avec votre technicien. Donnez de l'eau propre à volonté.</p>
      </Section>
      {mouvements.length > 0 && <Section titre="Derniers mouvements"><Liste>{mouvements.map((m) => <li key={m.id} className="flex min-h-16 items-center justify-between gap-3 py-2 pr-2 pl-4"><span><span className="block font-semibold">{m.type === 'achat' ? `Achat de ${nombre(m.kg, 1)} kg` : `Compté : ${nombre(m.kg, 1)} kg`}</span><span className="text-encre-2">{e.etat.aliments.find((a) => a.id === m.alimentId)?.nom}, {dateCourte(m.date)}</span></span><button type="button" onClick={() => agir('Mouvement effacé', (w) => w.supprimer('mouvements', m.id))} className="min-h-12 px-3 font-semibold text-urgence">Effacer</button></li>)}</Liste></Section>}
    </Page>
  )
}

export function Sante() {
  const e = useElevage()
  const { ouvrir } = useFeuille()
  const { agir } = useActions()
  const prevus = e.agenda().filter((t) => t.type === 'soin')
  const faits = e.etat.soins.filter((s) => s.faitLe).sort((a, b) => b.faitLe!.localeCompare(a.faitLe!))
  const attentes = faits.filter((s) => { const f = e.finAttente(s); return f && f > e.aujourdhui })
  return (
    <Page titre="Santé" retour="/plus" action={<Ajouter feuille={{ type: 'soin' }} nom="Noter un soin" />}>
      {attentes.length > 0 && <Section titre="Délais d'attente en cours"><div className="space-y-2.5">{attentes.map((s) => <Avis key={s.id} ton="urgent">{e.nomCible(s.cible)} : pas de viande avant le {dateCourte(e.finAttente(s)!)} ({s.nom}).</Avis>)}</div></Section>}
      <Section titre="Prévus">{prevus.length ? <ListeTaches taches={prevus} dates /> : <Vide titre="Aucun soin prévu" bouton={<Bouton onClick={() => ouvrir({ type: 'soin' })}>Noter un soin</Bouton>}>Demandez à votre vétérinaire les vaccins utiles dans votre région, puis notez leurs dates ici.</Vide>}</Section>
      {faits.length > 0 && <Section titre="Déjà faits"><Liste>{faits.slice(0, 30).map((s) => <li key={s.id} className="flex min-h-18 items-center justify-between gap-3 py-2 pr-2 pl-4"><span><span className="block font-semibold">{s.nom}</span><span className="block text-encre-2">{s.type === 'vaccin' ? 'Vaccin' : 'Traitement'}, {e.nomCible(s.cible)}, {dateCourte(s.faitLe!)}</span>{s.note && <span className="block text-encre-2">{s.note}</span>}</span><button type="button" onClick={() => agir('Soin effacé', (w) => w.supprimer('soins', s.id))} className="min-h-12 px-3 font-semibold text-urgence">Effacer</button></li>)}</Liste></Section>}
    </Page>
  )
}

const MODELES = [['Nettoyer les cages', 7], ['Nettoyer les abreuvoirs', 1], ['Désinfecter les mangeoires', 30], ['Désinfecter les cages vides', 0]] as const
export function Hygiene() {
  const e = useElevage()
  const { ouvrir } = useFeuille()
  const taches = e.agenda().filter((t) => t.categorie === 'hygiene')
  const connues = new Set(e.etat.taches.filter((t) => !t.terminee).map((t) => t.titre))
  const modeles = MODELES.filter(([t]) => !connues.has(t))
  const faites = e.etat.taches.filter((t) => t.categorie === 'hygiene').flatMap((t) => t.faites.map((d) => ({ titre: t.titre, d }))).sort((a, b) => b.d.localeCompare(a.d)).slice(0, 12)
  return (
    <Page titre="Hygiène" retour="/plus" action={<Ajouter feuille={{ type: 'tache', categorie: 'hygiene' }} nom="Planifier une tâche" />}>
      <Section titre="À faire">{taches.length ? <ListeTaches taches={taches} dates /> : <Vide titre="Rien de prévu">Ajoutez une tâche ci-dessous : elle reviendra toute seule au bon moment.</Vide>}</Section>
      {modeles.length > 0 && <Section titre="Ajouter une habitude"><Liste>{modeles.map(([t, j]) => <li key={t}><LigneLien titre={t} detail={j ? (j === 1 ? 'Tous les jours' : `Tous les ${j} jours`) : 'Entre deux lots'} onClick={() => ouvrir({ type: 'tache', categorie: 'hygiene', titre: t, repeteJours: j || undefined })} /></li>)}</Liste></Section>}
      {faites.length > 0 && <Section titre="Déjà fait"><Liste>{faites.map((f, i) => <li key={i} className="flex min-h-14 items-center gap-3 px-4"><Check size={20} className="text-marque" aria-hidden /><span className="flex-1 font-medium">{f.titre}</span><span className="text-encre-2">{dateCourte(f.d)}</span></li>)}</Liste></Section>}
      <p className="mt-6 px-1 text-encre-2">Le vide sanitaire se lance depuis la page Logement.</p>
    </Page>
  )
}

export function Logements() {
  const e = useElevage()
  const { ouvrir } = useFeuille()
  const { agir } = useActions()
  const sans = e.etat.lots.filter((l) => e.effectifLot(l) > 0 && !e.etat.logements.some((x) => x.id === l.logementId))
  return (
    <Page titre="Logement" retour="/plus" action={<Ajouter feuille={{ type: 'logement' }} nom="Ajouter un logement" />}>
      {sans.length > 0 && <div className="mt-4"><Avis ton="attention">Sans logement : {sans.map((l) => l.nom).join(', ')}. Précisez-le sur leur fiche pour calculer la place.</Avis></div>}
      {!e.etat.logements.length && <div className="mt-6"><Vide titre="Aucun logement" bouton={<Bouton onClick={() => ouvrir({ type: 'logement' })}>Ajouter un logement</Bouton>}>Donnez la surface : l'application calcule combien de lapins peuvent y vivre.</Vide></div>}
      <ul className="mt-4 grid gap-3 md:grid-cols-2">
        {e.etat.logements.map((l) => {
          const o = e.occupation(l)
          const part = o.maximum ? Math.min(100, (o.animaux / o.maximum) * 100) : 100
          return (
            <li key={l.id}><Carte>
              <div className="flex items-start justify-between gap-2"><h3 className="text-xl font-bold">{l.nom}</h3><BoutonLien onClick={() => ouvrir({ type: 'logement', id: l.id })}>Modifier</BoutonLien></div>
              <p className="text-encre-2">{nombre(l.surfaceM2, 1)} m², {l.type === 'engraissement' ? 'engraissement' : 'reproducteurs'}</p>
              <p className="mt-3"><span className={`font-titre text-4xl font-bold tracking-tight ${o.surcharge ? 'text-urgence' : ''}`}>{o.animaux}</span> <span className="font-semibold">pour {pluriel(o.maximum, 'place')}</span></p>
              <div className="mt-2 h-3 overflow-hidden rounded-full bg-surface-2" aria-hidden><div className={`h-full rounded-full ${o.surcharge ? 'bg-urgence' : 'bg-marque'}`} style={{ width: `${part}%` }} /></div>
              {o.surcharge > 0 && <p className="mt-2 font-semibold text-urgence">{pluriel(o.surcharge, 'lapin')} de trop</p>}
              {l.vide ? <div className="mt-4 space-y-2.5"><Avis>{l.vide.fin > e.aujourdhui ? `Vide sanitaire, encore ${pluriel(joursEntre(e.aujourdhui, l.vide.fin), 'jour')}` : 'Vide sanitaire terminé'}, jusqu'au {dateCourte(l.vide.fin)}.</Avis><Bouton genre="doux" onClick={() => agir('Vide sanitaire terminé', (w) => w.modifier('logements', l.id, { vide: undefined }))}>Terminer le vide sanitaire</Bouton></div>
                : <div className="mt-4"><Bouton genre="doux" onClick={() => ouvrir({ type: 'vide', id: l.id })}>Commencer un vide sanitaire</Bouton></div>}
            </Carte></li>
          )
        })}
      </ul>
    </Page>
  )
}

export function Produits() {
  const e = useElevage()
  const { ouvrir } = useFeuille()
  const [recherche, setRecherche] = useState('')
  const produits = e.etat.produits.filter((p) => `${p.nom} ${p.role}`.toLowerCase().includes(recherche.toLowerCase())).sort((a, b) => a.nom.localeCompare(b.nom))
  return (
    <Page titre="Produits" retour="/plus" action={<Ajouter feuille={{ type: 'produit' }} nom="Ajouter un produit" />}>
      {e.etat.produits.length > 5 && <input type="search" aria-label="Rechercher un produit" placeholder="Rechercher" value={recherche} onChange={(x) => setRecherche(x.target.value)} className="mt-2 min-h-13 w-full rounded-2xl bg-surface px-4" />}
      {!e.etat.produits.length ? <div className="mt-6"><Vide titre="Aucun produit" bouton={<Bouton onClick={() => ouvrir({ type: 'produit' })}>Ajouter un produit</Bouton>}>Gardez ici la dose et la fréquence de chaque produit, recopiées de la notice ou de l'ordonnance.</Vide></div> : (
        <ul className="mt-4 grid gap-3 md:grid-cols-2">{produits.map((p) => (
          <li key={p.id}><Carte>
            <div className="flex items-start justify-between gap-2"><h3 className="text-xl font-bold">{p.nom}</h3><BoutonLien onClick={() => ouvrir({ type: 'produit', id: p.id })}>Modifier</BoutonLien></div>
            {p.role && <p className="text-encre-2">{p.role}</p>}
            <dl className="mt-3 grid grid-cols-2 gap-3"><div><dt className="text-sm text-encre-2">Dose</dt><dd className="font-semibold">{p.dose || 'Non précisée'}</dd></div><div><dt className="text-sm text-encre-2">Fréquence</dt><dd className="font-semibold">{p.frequence || 'Non précisée'}</dd></div><div className="col-span-2"><dt className="text-sm text-encre-2">Délai d'attente</dt><dd className="font-semibold">{p.attenteJours ? pluriel(p.attenteJours, 'jour') : 'Aucun noté'}</dd></div></dl>
            <div className="mt-4"><Bouton genre="doux" onClick={() => ouvrir({ type: 'soin', produitId: p.id })}>Utiliser pour un soin</Bouton></div>
          </Carte></li>
        ))}</ul>)}
    </Page>
  )
}
