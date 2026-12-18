import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { useState } from 'react'
import { dateRelative, joursEntre } from '../domain/dates'
import type { TacheAgenda } from '../domain/elevage'
import { IconeCategorie } from './base'
import { demandeSaisie, useElevage, useFeuille, useTraiter } from './contexte'

export function ListeTaches({ taches, dates }: { taches: TacheAgenda[]; dates?: boolean }) {
  return (
    <ul className="overflow-hidden rounded-3xl bg-surface">
      <AnimatePresence initial={false}>
        {taches.map((t) => (
          <m.li key={`${t.cle}:${t.date}`} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.24, ease: [0.3, 0, 0.2, 1] }} className="overflow-hidden border-ligne not-first:border-t">
            <LigneTache tache={t} dates={dates} />
          </m.li>
        ))}
      </AnimatePresence>
    </ul>
  )
}

function LigneTache({ tache: t, dates }: { tache: TacheAgenda; dates?: boolean }) {
  const { aujourdhui } = useElevage()
  const { ouvrir } = useFeuille()
  const traiter = useTraiter()
  const [cochee, setCochee] = useState(false)
  const ecart = joursEntre(t.date, aujourdhui)
  const enRetard = ecart > 0 && !t.conseil
  const cocher = () => {
    if (cochee) return
    setCochee(true)
    navigator.vibrate?.(12)
    // Le temps de voir la coche se tracer avant que la ligne se replie.
    setTimeout(async () => { if (!(await traiter(t))) setCochee(false) }, 300)
  }
  const quand = enRetard ? dateRelative(t.date, aujourdhui) : ecart > 0 ? `Conseillée depuis ${ecart} jour${ecart > 1 ? 's' : ''}` : dates ? dateRelative(t.date, aujourdhui) : null
  return (
    <div className="flex items-center pr-2">
      <button type="button" onClick={() => ouvrir({ type: 'echeance', cle: t.cle })} className="flex min-h-19 min-w-0 flex-1 items-center gap-3.5 py-3 pl-4 text-left active:bg-surface-2">
        <IconeCategorie categorie={t.categorie} />
        <span className="min-w-0">
          <span className="block text-lg leading-snug font-semibold">{t.titre}</span>
          <span className="block leading-snug text-encre-2">{t.sujet}{quand && <span className={enRetard ? 'font-semibold text-urgence' : ''}>, {quand.toLowerCase()}</span>}</span>
        </span>
      </button>
      {demandeSaisie(t) ? (
        <button type="button" onClick={() => traiter(t)} aria-label={`Noter : ${t.titre}, ${t.sujet}`} className="appui ml-2 min-h-12 shrink-0 rounded-2xl bg-marque-doux px-4 font-semibold text-marque">Noter</button>
      ) : (
        <button type="button" onClick={cocher} aria-label={`Terminer : ${t.titre}, ${t.sujet}`} className="appui grid size-14 shrink-0 place-items-center rounded-full">
          <span className="relative grid size-9 place-items-center rounded-full border-[2.5px] border-marque">
            <m.span className="absolute -inset-0.5 rounded-full bg-marque" initial={false} animate={{ scale: cochee ? 1 : 0 }} transition={{ type: 'spring', stiffness: 600, damping: 26 }} />
            <m.span className="absolute -inset-0.5 rounded-full border-2 border-vif" initial={false} animate={cochee ? { scale: 1.7, opacity: [1, 0] } : { scale: 1, opacity: 0 }} transition={{ duration: 0.3 }} />
            <svg viewBox="0 0 24 24" className="relative size-5 text-sur-marque" fill="none" stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <m.path d="M5 12.5L10 17.5L19 7" initial={false} animate={{ pathLength: cochee ? 1 : 0, opacity: cochee ? 1 : 0 }} transition={{ duration: 0.18, delay: cochee ? 0.07 : 0 }} />
            </svg>
          </span>
        </button>
      )}
    </div>
  )
}
