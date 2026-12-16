import { Baby, ChevronLeft, ChevronRight, CircleCheck, Heart, Sparkles, Syringe, TriangleAlert, Wheat, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useViewTransitionState } from 'react-router'
import type { Animal, Categorie } from '../data/schema'
import type { Statut } from '../domain/elevage'
import { useElevage } from './contexte'

export const nombre = (n: number, decimales = 0) => n.toLocaleString('fr-FR', { maximumFractionDigits: decimales })
export const pluriel = (n: number, mot: string, pluriels = `${mot}s`) => `${nombre(n)} ${Math.abs(n) > 1 ? pluriels : mot}`
export const MANQUE = 'Pas encore'

export const CATEGORIES: Record<Categorie, { nom: string; Icone: LucideIcon; teinte: string; point: string }> = {
  reproduction: { nom: 'Reproduction', Icone: Heart, teinte: 'bg-reproduction-doux text-reproduction', point: 'bg-reproduction' },
  sante: { nom: 'Santé', Icone: Syringe, teinte: 'bg-sante-doux text-sante', point: 'bg-sante' },
  hygiene: { nom: 'Hygiène', Icone: Sparkles, teinte: 'bg-hygiene-doux text-hygiene', point: 'bg-hygiene' },
  alimentation: { nom: 'Alimentation', Icone: Wheat, teinte: 'bg-alimentation-doux text-alimentation', point: 'bg-alimentation' },
  autre: { nom: 'Autre', Icone: CircleCheck, teinte: 'bg-surface-2 text-encre-2', point: 'bg-encre-2' },
}
export function IconeCategorie({ categorie }: { categorie: Categorie }) {
  const { Icone, teinte } = CATEGORIES[categorie]
  return <span className={`grid size-11 shrink-0 place-items-center rounded-2xl ${teinte}`}><Icone size={21} aria-hidden /></span>
}

export function Page({ titre, retour, action, children }: { titre: string; retour?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <main className="mx-auto max-w-5xl px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-36">
      <header className="flex min-h-14 items-center gap-1">
        {retour && <Link to={retour} viewTransition aria-label="Retour" className="appui -ml-3 grid size-12 shrink-0 place-items-center rounded-full"><ChevronLeft aria-hidden /></Link>}
        <h1 className="flex-1 text-3xl font-bold tracking-tight">{titre}</h1>
        {action}
      </header>
      {children}
    </main>
  )
}

export const Section = ({ titre, action, children }: { titre?: string; action?: ReactNode; children: ReactNode }) => (
  <section className="mt-7">
    {titre && <div className="mb-2.5 flex min-h-8 items-center justify-between gap-3 px-1"><h2 className="text-xl font-bold tracking-tight">{titre}</h2>{action}</div>}
    {children}
  </section>
)
export const Carte = ({ children, className = '' }: { children: ReactNode; className?: string }) => <div className={`rounded-3xl bg-surface p-5 ${className}`}>{children}</div>
export const Liste = ({ children, longue }: { children: ReactNode; longue?: boolean }) => <ul className={`divide-y divide-ligne overflow-hidden rounded-3xl bg-surface ${longue ? 'liste-longue' : ''}`}>{children}</ul>

/** Ne nomme que la ligne touchée : nommer toute la liste ralentit chaque changement d'écran. */
function Partage({ to, nom, children }: { to: string; nom: string; children: ReactNode }) {
  return <span style={{ viewTransitionName: useViewTransitionState(to) ? nom : undefined }}>{children}</span>
}

export function LigneLien({ to, onClick, icone, titre, detail, fin, nomTransition }: { to?: string; onClick?: () => void; icone?: ReactNode; titre: ReactNode; detail?: ReactNode; fin?: ReactNode; nomTransition?: string }) {
  const contenu = (
    <>
      {nomTransition ? <Partage to={to!} nom={nomTransition}>{icone}</Partage> : icone}
      <span className="min-w-0 flex-1"><span className="block truncate text-lg leading-snug font-semibold">{titre}</span>{detail && <span className="block text-encre-2">{detail}</span>}</span>
      {fin}
      <ChevronRight size={20} className="shrink-0 text-encre-2" aria-hidden />
    </>
  )
  const classe = 'flex min-h-18 w-full items-center gap-4 px-4 py-3 text-left active:bg-surface-2'
  return to ? <Link to={to} viewTransition className={classe}>{contenu}</Link> : <button type="button" onClick={onClick} className={classe}>{contenu}</button>
}

export const Bouton = ({ children, onClick, genre = 'plein', type = 'button', disabled }: { children: ReactNode; onClick?: () => void; genre?: 'plein' | 'doux' | 'danger'; type?: 'button' | 'submit'; disabled?: boolean }) => (
  <button type={type} onClick={onClick} disabled={disabled} className={`appui inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 text-lg font-semibold ${genre === 'plein' ? 'bg-marque text-sur-marque' : genre === 'doux' ? 'bg-surface-2 text-encre' : 'bg-urgence-doux text-urgence'}`}>{children}</button>
)
export const BoutonLien = ({ children, onClick }: { children: ReactNode; onClick: () => void }) => (
  <button type="button" onClick={onClick} className="appui -my-2 min-h-12 rounded-xl px-2 text-left font-semibold text-marque">{children}</button>
)
export const Donnee = ({ nom, children }: { nom: string; children: ReactNode }) => (
  <div className="flex min-h-12 items-center justify-between gap-4 py-2"><dt className="text-encre-2">{nom}</dt><dd className="text-right font-semibold">{children}</dd></div>
)
export const Avis = ({ children, ton = 'info' }: { children: ReactNode; ton?: 'info' | 'attention' | 'urgent' }) => (
  <p className={`flex gap-3 rounded-2xl px-4 py-3 font-medium ${ton === 'urgent' ? 'bg-urgence-doux text-urgence' : ton === 'attention' ? 'bg-alimentation-doux text-alimentation' : 'bg-marque-doux text-marque'}`}>
    {ton !== 'info' && <TriangleAlert size={20} className="mt-0.5 shrink-0" aria-hidden />}<span>{children}</span>
  </p>
)
export const Vide = ({ titre, children, bouton }: { titre: string; children: ReactNode; bouton?: ReactNode }) => (
  <Carte className="text-center"><p className="font-titre text-xl font-bold">{titre}</p><p className="mx-auto mt-1 max-w-sm text-encre-2">{children}</p>{bouton && <div className="mt-5">{bouton}</div>}</Carte>
)

const STATUTS: Record<Statut, [string, string]> = {
  gestante: ['Gestante', 'bg-reproduction-doux text-reproduction'], 'a-confirmer': ['Saillie, à confirmer', 'bg-reproduction-doux text-reproduction'],
  allaitante: ['Allaitante', 'bg-sante-doux text-sante'], repos: ['Disponible', 'bg-marque-doux text-marque'], jeune: ['Trop jeune', 'bg-surface-2 text-encre-2'], sorti: ['Sorti', 'bg-surface-2 text-encre-2'],
}
export function Statuts({ animal }: { animal: Animal }) {
  const e = useElevage()
  const sortie = { mort: 'Mort', vendu: 'Vendu', reforme: 'Réformé', actif: '' }[animal.statut]
  return (
    <span className="flex flex-wrap gap-1.5">
      {e.statuts(animal).map((s) => <span key={s} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-sm font-semibold ${STATUTS[s][1]}`}>{s === 'allaitante' && <Baby size={14} aria-hidden />}{sortie || STATUTS[s][0]}</span>)}
      {animal.statut === 'actif' && e.attente('animal', animal.id) && <span className="rounded-full bg-urgence-doux px-2.5 py-0.5 text-sm font-semibold text-urgence">Sous délai d'attente</span>}
    </span>
  )
}
