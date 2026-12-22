import { ArrowRight } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { creerElevageVide, remplacerTout } from '../data/db'
import { elevageExemple } from '../data/exemple'
import { versJour } from '../domain/dates'
import { Bouton } from '../ui/base'
import { Texte } from '../ui/champs'
import { useActions, useElevage } from '../ui/contexte'
import { Paysage } from '../ui/Lapin'
import { Logo } from '../ui/Logo'

export default function Bienvenue() {
  const e = useElevage()
  const { dire } = useActions()
  const naviguer = useNavigate()
  const [etape, setEtape] = useState<'espece' | 'nom'>('espece')
  const [nom, setNom] = useState('')
  const lancer = async (action: () => Promise<void>) => {
    try { await action() } catch { dire("Impossible d'enregistrer sur ce téléphone. Quittez la navigation privée, puis réessayez.", true) }
  }
  // L'élevage vient d'être créé, ou existait déjà : on attend la base plutôt que de naviguer trop tôt.
  if (e.reglages) return <Navigate to="/" replace />
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col">
      <div className="relative h-[34dvh] min-h-52 overflow-hidden bg-heros px-5 pt-[max(1.25rem,env(safe-area-inset-top))] text-sur-heros">
        <Paysage nuit={false} />
        <div className="relative"><Logo taille={42} trace /></div>
      </div>
      <div className="flex flex-1 flex-col px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {etape === 'espece' ? (
          <>
            <h1 className="text-4xl leading-[1.08] font-bold tracking-tight text-balance">Votre élevage, bien suivi chaque jour</h1>
            <p className="mt-3 text-lg text-encre-2">Notez une saillie, l'application calcule la suite et vous dit quoi faire. Même sans internet.</p>
            <h2 className="mt-7 mb-2 text-lg font-bold">Que voulez-vous élever&nbsp;?</h2>
            <button type="button" onClick={() => setEtape('nom')} className="appui flex min-h-18 items-center justify-between rounded-3xl bg-vif px-6 text-sur-vif"><span className="font-titre text-2xl font-bold">Lapins</span><ArrowRight aria-hidden /></button>
            <ul className="mt-1 divide-y divide-ligne">{['Porcs', 'Poules'].map((x) => <li key={x} className="flex min-h-14 items-center justify-between px-6 text-lg font-semibold text-encre-2">{x}<span className="text-base font-medium">Bientôt</span></li>)}</ul>
          </>
        ) : (
          <form className="flex flex-1 flex-col" onSubmit={(ev) => { ev.preventDefault(); void lancer(() => creerElevageVide(nom.trim() || 'Mon élevage')) }}>
            <h1 className="text-4xl leading-[1.08] font-bold tracking-tight">Comment s'appelle votre élevage&nbsp;?</h1>
            <div className="mt-6"><Texte nom="nom" label="Nom" valeur={nom} changer={setNom} exemple="Mon élevage" aide="Vous pourrez le changer plus tard." /></div>
            <div className="mt-auto space-y-2.5 pt-8">
              <Bouton type="submit">Créer mon élevage</Bouton>
              <Bouton genre="doux" onClick={() => lancer(() => remplacerTout(elevageExemple(versJour(new Date()))))}>Essayer avec un exemple</Bouton>
              <button type="button" onClick={() => naviguer('/restaurer')} className="min-h-12 w-full font-semibold text-marque">J'ai déjà une sauvegarde</button>
            </div>
          </form>
        )}
      </div>
    </main>
  )
}
