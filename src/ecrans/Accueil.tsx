import { ArrowRight, Check, Download, Lightbulb, Rabbit, X } from 'lucide-react'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { useState } from 'react'
import { Link } from 'react-router'
import { db } from '../data/db'
import { ajouterJours, dateLongue } from '../domain/dates'
import type { Conseil } from '../domain/elevage'
import { gestation, gestationEnCours } from '../domain/reproduction'
import { Anneau } from '../ui/Anneau'
import { Bouton, Carte, nombre, pluriel, Section } from '../ui/base'
import { useActions, useElevage, useFeuille } from '../ui/contexte'
import { estInstallee, estIOS, useInstallation } from '../ui/installation'
import { Paysage } from '../ui/Lapin'
import { ListeTaches } from '../ui/LigneTache'

export function Accueil() {
  const e = useElevage()
  const { ouvrir } = useFeuille()
  const j = e.aujourdhui
  const agenda = e.agenda()
  const aFaire = agenda.filter((t) => t.date <= j && !t.conseil)
  const conseillees = agenda.filter((t) => t.date <= j && t.conseil)
  const semaine = agenda.filter((t) => t.date > j && t.date <= ajouterJours(j, 7))
  const retards = aFaire.filter((t) => t.date < j).length
  const conseils = e.conseils()
  const gestantes = e.etat.cycles.filter((c) => gestationEnCours(c, j) && e.animal(c.femelleId)?.statut === 'actif').sort((a, b) => a.saillie.localeCompare(b.saillie)).slice(0, 10)
  const heure = new Date().getHours()
  const nuit = heure >= 18 || heure < 6
  const perf = e.performances(ajouterJours(j, -365))
  const vide = e.totaux.total === 0 && e.etat.cycles.length === 0

  return (
    <>
      <header className="relative overflow-hidden bg-heros text-sur-heros">
        <Paysage nuit={nuit} />
        <div className="relative mx-auto max-w-5xl px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-24">
          <p className="font-titre text-lg font-semibold">{e.reglages!.nomElevage}</p>
          <p className="text-sur-heros-2 first-letter:uppercase">{dateLongue(j)}</p>
          <h1 className="mt-4 max-w-60 text-3xl leading-none font-bold tracking-tight">
            {vide ? 'Bienvenue' : aFaire.length === 0 ? 'Tout est à jour' : (
              <>
                <span className="inline-grid overflow-hidden align-bottom text-7xl leading-[0.95]" aria-live="polite">
                  <AnimatePresence initial={false}>
                    <m.span key={aFaire.length} className="[grid-area:1/1]" initial={{ y: '60%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: '-60%', opacity: 0 }} transition={{ duration: 0.22 }}>{aFaire.length}</m.span>
                  </AnimatePresence>
                </span>{' '}
                <span className="block">{aFaire.length > 1 ? 'tâches à faire' : 'tâche à faire'}</span>
              </>
            )}
          </h1>
          {retards > 0 && <p className="mt-1.5 font-semibold text-vif">dont {retards} en retard</p>}
        </div>
      </header>

      <main className="relative mx-auto -mt-9 max-w-5xl px-4 pb-36">
        {e.reglages!.exemple && <BandeauExemple />}
        {vide ? <Depart /> : (
          <div className="gap-x-6 md:grid md:grid-cols-2">
            <div>
              {aFaire.length > 0 ? <ListeTaches taches={aFaire} /> : (
                <m.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
                  <Carte className="flex items-center gap-4"><span className="grid size-12 shrink-0 place-items-center rounded-full bg-vif text-sur-vif"><Check aria-hidden /></span><p><span className="block text-lg font-semibold">Tout est fait pour aujourd'hui</span><span className="text-encre-2">{semaine.length ? `${pluriel(semaine.length, 'tâche')} dans les 7 jours.` : 'Rien de prévu dans les 7 jours.'}</span></p></Carte>
                </m.div>
              )}
              {conseillees.length > 0 && <Section titre="Vous pouvez aussi"><ListeTaches taches={conseillees} /></Section>}
              {semaine.length > 0 && <Section titre="Cette semaine" action={<Link to="/agenda" viewTransition className="grid min-h-12 place-items-center px-1 font-semibold text-marque">Agenda</Link>}><ListeTaches taches={semaine.slice(0, 4)} dates /></Section>}
              {gestantes.length > 0 && (
                <Section titre="Gestations">
                  <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
                    {gestantes.map((c) => {
                      const g = gestation(c.saillie, j, e.p)
                      return (
                        <li key={c.id} className="w-64 shrink-0 snap-start">
                          <Link to={`/animaux/${c.femelleId}`} viewTransition className="appui flex h-full items-center gap-4 rounded-3xl bg-surface p-4"><Anneau {...g} /><span><span className="block text-lg font-semibold">{e.nomAnimal(c.femelleId)}</span><span className="block leading-snug text-encre-2">{c.palpation ? 'Mise bas' : 'À confirmer, mise bas'} {dateLongue(g.miseBasPrevue)}</span></span></Link>
                        </li>
                      )
                    })}
                  </ul>
                </Section>
              )}
            </div>
            <div>
              {conseils.length > 0 && <Section titre="Conseils"><Conseils conseils={conseils} /></Section>}
              <Section titre="En bref">
                <div className="grid grid-cols-2 gap-3">
                  <Tuile to="/animaux" valeur={nombre(e.totaux.total)} nom="lapins" detail={`${pluriel(e.totaux.reproducteurs, 'reproducteur')}, ${pluriel(e.totaux.jeunes + e.totaux.enLots, 'jeune')}`} />
                  <Tuile to="/plus/alimentation" {...tuileAliment(e)} />
                  <Tuile to="/plus/statistiques" valeur={perf.nesParPortee === null ? '–' : nombre(perf.nesParPortee, 1)} nom="nés par portée" detail={perf.portees ? `sur ${pluriel(perf.portees, 'portée')}, 12 mois` : 'Pas encore de portée'} />
                  <Tuile to="/plus/logement" {...tuilePlace(e)} />
                </div>
              </Section>
              <Installer />
            </div>
          </div>
        )}
      </main>
    </>
  )

  function Depart() {
    return (
      <Carte>
        <span className="grid size-14 place-items-center rounded-2xl bg-marque-doux text-marque"><Rabbit size={28} aria-hidden /></span>
        <h2 className="mt-4 text-2xl font-bold tracking-tight">Ajoutez vos premiers lapins</h2>
        <p className="mt-1 mb-5 text-lg text-encre-2">Commencez par vos femelles et vos mâles. Ajoutez ensuite les lots de jeunes.</p>
        <div className="space-y-2.5"><Bouton onClick={() => ouvrir({ type: 'animal' })}>Ajouter un reproducteur</Bouton><Bouton genre="doux" onClick={() => ouvrir({ type: 'lot' })}>Ajouter un lot de jeunes</Bouton><Bouton genre="doux" onClick={() => ouvrir({ type: 'logement' })}>Ajouter un logement</Bouton></div>
      </Carte>
    )
  }
}

type E = ReturnType<typeof useElevage>
function tuileAliment(e: E) {
  const jours = e.etat.aliments.map((a) => e.stock(a.id)?.jours).filter((x): x is number => typeof x === 'number')
  const kg = e.etat.aliments.reduce((s, a) => s + e.rationKg(a.id), 0)
  const detail = `${nombre(kg, 1)} kg à donner aujourd'hui`
  return jours.length ? { valeur: nombre(Math.min(...jours)), nom: Math.min(...jours) > 1 ? "jours d'aliment" : "jour d'aliment", detail } : { valeur: '–', nom: 'stock inconnu', detail }
}
function tuilePlace(e: E) {
  const o = e.etat.logements.map((l) => e.occupation(l))
  if (!o.length) return { valeur: '–', nom: 'places', detail: 'Aucun logement noté' }
  const surcharge = o.reduce((s, x) => s + x.surcharge, 0)
  const libres = e.etat.logements.reduce((s, l, i) => s + (l.vide ? 0 : Math.max(0, o[i]!.maximum - o[i]!.animaux)), 0)
  return surcharge ? { valeur: nombre(surcharge), nom: 'lapins de trop', detail: 'Un logement est trop plein', urgent: true } : { valeur: nombre(libres), nom: 'places libres', detail: pluriel(o.length, 'logement') }
}
const Tuile = ({ to, valeur, nom, detail, urgent }: { to: string; valeur: string; nom: string; detail: string; urgent?: boolean }) => (
  <Link to={to} viewTransition className="appui rounded-3xl bg-surface p-4"><span className={`block font-titre text-4xl font-bold tracking-tight ${urgent ? 'text-urgence' : 'text-marque'}`}>{valeur}</span><span className="block font-semibold">{nom}</span><span className="mt-1 block text-sm leading-snug text-encre-2">{detail}</span></Link>
)
export const Conseils = ({ conseils }: { conseils: Conseil[] }) => (
  <ul className="space-y-2.5">
    {conseils.map((c) => (
      <li key={c.id}><Link to={c.lien} viewTransition className={`appui flex items-center gap-3.5 rounded-3xl p-4 ${c.urgent ? 'bg-urgence-doux text-urgence' : 'bg-surface'}`}><Lightbulb size={22} className={`shrink-0 ${c.urgent ? '' : 'text-marque'}`} aria-hidden /><span className="flex-1 leading-snug"><span className="font-semibold">{c.constat}</span> {c.action}</span><ArrowRight size={18} className="shrink-0" aria-hidden /></Link></li>
    ))}
  </ul>
)

function BandeauExemple() {
  const { dire } = useActions()
  const effacer = async () => {
    try { await Promise.all(db.tables.map((t) => t.clear())) } catch { dire("L'exemple n'a pas pu être effacé. Réessayez.", true) }
  }
  return (
    <div className="mb-3 flex items-center justify-between gap-3 rounded-3xl bg-alimentation-doux py-1.5 pr-2 pl-4 text-alimentation"><p className="leading-snug font-medium">Animaux fictifs</p><button type="button" onClick={effacer} className="appui min-h-12 shrink-0 rounded-2xl px-3 font-bold underline underline-offset-4">Commencer le mien</button></div>
  )
}

function Installer() {
  const installer = useInstallation()
  const [masque, setMasque] = useState(() => !!localStorage.getItem('installation-masquee'))
  if (masque || estInstallee() || !localStorage.getItem('premiere-action') || (!installer && !estIOS())) return null
  return (
    <Section>
      <Carte className="flex items-start gap-3"><Download className="mt-1 shrink-0 text-marque" aria-hidden />
        <div className="flex-1"><p className="text-lg font-semibold">Gardez l'application sous la main</p>
          {installer ? <div className="mt-3"><Bouton onClick={installer}>Installer sur le téléphone</Bouton></div> : <p className="mt-1 text-encre-2">Dans Safari, touchez Partager, puis « Sur l'écran d'accueil ».</p>}
        </div>
        <button type="button" aria-label="Ne plus proposer" onClick={() => { localStorage.setItem('installation-masquee', '1'); setMasque(true) }} className="-mt-2 -mr-2 grid size-12 shrink-0 place-items-center"><X size={20} aria-hidden /></button>
      </Carte>
    </Section>
  )
}
