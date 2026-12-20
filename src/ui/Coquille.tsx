import { CalendarDays, House, Menu, Plus, Rabbit } from 'lucide-react'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { Suspense } from 'react'
import { Navigate, NavLink, Outlet, ScrollRestoration } from 'react-router'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { useActions, useElevage, useFeuille } from './contexte'
import { Panneau } from './Panneau'

const ONGLETS = [['/', 'Accueil', House], ['/animaux', 'Animaux', Rabbit], null, ['/agenda', 'Agenda', CalendarDays], ['/plus', 'Plus', Menu]] as const

export function Coquille() {
  const e = useElevage()
  const { feuille, ouvrir } = useFeuille()
  const { needRefresh: [miseAJour], updateServiceWorker } = useRegisterSW()
  if (!e.reglages) return <Navigate to="/bienvenue" replace />
  return (
    <>
      <Suspense><Outlet /></Suspense>
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20">
        <Messages />
        {miseAJour && !feuille && (
          <div className="pointer-events-auto mx-auto mb-2 flex max-w-md items-center justify-between gap-3 rounded-2xl bg-encre py-1.5 pr-1.5 pl-5 text-fond max-md:mx-3">
            Nouvelle version prête<button type="button" onClick={() => updateServiceWorker(true)} className="min-h-12 rounded-xl px-4 font-bold underline underline-offset-4">Mettre à jour</button>
          </div>
        )}
        <nav aria-label="Navigation principale" className="pointer-events-auto mx-auto max-w-lg border-t border-ligne bg-surface px-2 pb-[env(safe-area-inset-bottom)] md:mb-4 md:rounded-3xl md:border">
          <ul className="grid grid-cols-5 items-center">
            {ONGLETS.map((o) => o ? (
              <li key={o[0]}>
                <NavLink to={o[0]} end={o[0] === '/'} viewTransition className="group flex min-h-17 flex-col items-center justify-center gap-0.5 text-sm font-semibold text-encre-2 aria-[current=page]:text-marque">
                  {(() => { const I = o[2]; return <span className="grid h-8 w-14 place-items-center rounded-full transition-colors group-aria-[current=page]:bg-marque-doux"><I size={23} aria-hidden /></span> })()}{o[1]}
                </NavLink>
              </li>
            ) : (
              <li key="plus" className="grid place-items-center">
                <button type="button" onClick={() => ouvrir({ type: 'menu' })} aria-label="Ajouter" className="appui grid size-15 place-items-center rounded-[1.4rem] bg-vif text-sur-vif"><Plus size={30} strokeWidth={2.6} aria-hidden /></button>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <Panneau />
      <ScrollRestoration getKey={(l) => l.pathname} />
    </>
  )
}

function Messages() {
  const { message, effacerMessage, dire } = useActions()
  return (
    <div role="status" className="px-3 pb-2">
      <AnimatePresence mode="popLayout">
        {message && (
          <m.div key={message.id} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }} transition={{ duration: 0.2 }} className={`pointer-events-auto mx-auto flex min-h-14 max-w-md items-center justify-between gap-3 rounded-2xl py-1 pr-1 pl-5 ${message.erreur ? 'bg-urgence-doux text-urgence' : 'bg-encre text-fond'}`}>
            <span className="font-medium">{message.texte}</span>
            {message.annuler && <button type="button" onClick={async () => { effacerMessage(); try { await message.annuler!() } catch { dire("L'annulation a échoué.", true) } }} className="appui min-h-12 shrink-0 rounded-xl px-4 font-bold underline underline-offset-4">Annuler</button>}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}
