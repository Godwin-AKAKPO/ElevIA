import { Minus, Plus, X } from 'lucide-react'
import { createContext, use, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { versJour } from '../domain/dates'
import { Bouton } from './base'

/** « 12,5 » ou « 12.5 » donnent 12.5. Vide ou illisible donne null. */
export const lireNombre = (v: string): number | null => {
  const n = Number(v.trim().replace(',', '.'))
  return v.trim() && Number.isFinite(n) ? n : null
}
export const entierPositif = (v: string) => { const n = lireNombre(v); return n !== null && Number.isInteger(n) && n >= 0 }

const CtxErreurs = createContext<Record<string, string>>({})
type Valeurs = Record<string, string | boolean>

interface Props<V extends Valeurs> {
  titre: string
  /** Identifie le brouillon : une saisie interrompue est retrouvée dans la journée. */
  cle: string
  initial: V
  bouton: string
  verifier?: (v: V) => Partial<Record<keyof V, string | false | null | undefined>>
  enregistrer: (v: V) => Promise<boolean>
  apres: () => void
  children: (v: V, set: <K extends keyof V>(k: K, x: V[K]) => void) => ReactNode
  pied?: ReactNode
}
export function Formulaire<V extends Valeurs>({ titre, cle, initial, bouton, verifier, enregistrer, apres, children, pied }: Props<V>) {
  const stockage = `brouillon:${cle}`
  const [repris, setRepris] = useState(false)
  const [v, setV] = useState<V>(() => {
    try {
      const b = JSON.parse(localStorage.getItem(stockage) ?? 'null') as { jour: string; v: V } | null
      if (b?.jour === versJour(new Date())) { queueMicrotask(() => setRepris(true)); return { ...initial, ...b.v } }
      localStorage.removeItem(stockage)
    } catch { /* brouillon illisible : on repart de zéro */ }
    return initial
  })
  const [erreurs, setErreurs] = useState<Record<string, string>>({})
  const [envoi, setEnvoi] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  const set = <K extends keyof V>(k: K, x: V[K]) => {
    const suivant = { ...v, [k]: x }
    setV(suivant)
    setErreurs((e) => ({ ...e, [k as string]: '' }))
    try { localStorage.setItem(stockage, JSON.stringify({ jour: versJour(new Date()), v: suivant })) } catch { /* stockage plein : la saisie continue */ }
  }
  useEffect(() => { form.current?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus() }, [erreurs])
  const soumettre = async () => {
    if (envoi) return
    const err = Object.fromEntries(Object.entries(verifier?.(v) ?? {}).filter(([, m]) => m)) as Record<string, string>
    setErreurs(err)
    if (Object.keys(err).length) return
    setEnvoi(true)
    if (await enregistrer(v)) { localStorage.removeItem(stockage); apres() } else setEnvoi(false)
  }
  return (
    <CtxErreurs value={erreurs}>
      <form ref={form} noValidate onSubmit={(e) => { e.preventDefault(); void soumettre() }}>
        <h2 className="text-2xl font-bold tracking-tight">{titre}</h2>
        {repris && (
          <p className="mt-2 flex flex-wrap items-center gap-x-2 text-encre-2">Votre saisie a été retrouvée.
            <button type="button" className="min-h-12 font-semibold text-marque" onClick={() => { localStorage.removeItem(stockage); setV(initial); setRepris(false) }}>Recommencer</button>
          </p>
        )}
        <div className="mt-5 space-y-5">{children(v, set)}</div>
        <div className="sticky bottom-0 -mx-5 mt-6 bg-surface px-5 pt-3 pb-1"><Bouton type="submit" disabled={envoi}>{bouton}</Bouton></div>
        {pied && <div className="mt-3">{pied}</div>}
      </form>
    </CtxErreurs>
  )
}

const CLASSE = 'block min-h-13 w-full min-w-0 appearance-none rounded-2xl border-2 border-transparent bg-surface-2 px-4 text-encre placeholder:text-encre-2 aria-invalid:border-urgence'
interface PropsChamp { nom: string; label: string; aide?: ReactNode }
function Champ({ nom, label, aide, children }: PropsChamp & { children: (p: { id: string; 'aria-invalid': boolean; 'aria-describedby': string }) => ReactNode }) {
  const id = useId()
  const erreur = use(CtxErreurs)[nom]
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">{label}</label>
      {children({ id, 'aria-invalid': !!erreur, 'aria-describedby': `${id}-aide` })}
      <p id={`${id}-aide`} className={`mt-1.5 empty:hidden ${erreur ? 'font-semibold text-urgence' : 'text-encre-2'}`}>{erreur || aide}</p>
    </div>
  )
}
type Edite = PropsChamp & { valeur: string; changer: (v: string) => void }
export const Texte = ({ valeur, changer, suggestions, exemple, ...p }: Edite & { suggestions?: string[]; exemple?: string }) => (
  <Champ {...p}>{(a) => (
    <>
      <input {...a} type="text" value={valeur} placeholder={exemple} autoComplete="off" list={suggestions && `${a.id}-l`} onChange={(e) => changer(e.target.value)} className={CLASSE} />
      {suggestions && <datalist id={`${a.id}-l`}>{suggestions.map((s) => <option key={s} value={s} />)}</datalist>}
    </>
  )}</Champ>
)
export const DateChamp = ({ valeur, changer, max, ...p }: Edite & { max?: string }) => (
  <Champ {...p}>{(a) => <input {...a} type="date" value={valeur} max={max} onChange={(e) => changer(e.target.value)} className={CLASSE} />}</Champ>
)
export const Choix = ({ valeur, changer, options, ...p }: Edite & { options: readonly (readonly [string, string])[] }) => (
  <Champ {...p}>{(a) => <select {...a} value={valeur} onChange={(e) => changer(e.target.value)} className={CLASSE}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>}</Champ>
)
/** Nombre avec boutons − et +, pour les petites quantités. */
export function Compteur({ valeur, changer, ...p }: Edite) {
  const pas = (d: number) => changer(String(Math.max(0, (lireNombre(valeur) ?? 0) + d)))
  const bouton = 'appui grid size-13 shrink-0 place-items-center rounded-2xl bg-marque-doux text-marque'
  return (
    <Champ {...p}>{(a) => (
      <div className="flex gap-2">
        <button type="button" aria-label={`${p.label} : moins`} onClick={() => pas(-1)} className={bouton}><Minus aria-hidden /></button>
        <input {...a} type="text" inputMode="numeric" value={valeur} onChange={(e) => changer(e.target.value)} className={`${CLASSE} text-center font-titre text-2xl font-bold`} />
        <button type="button" aria-label={`${p.label} : plus`} onClick={() => pas(1)} className={bouton}><Plus aria-hidden /></button>
      </div>
    )}</Champ>
  )
}
export const Nombre = ({ valeur, changer, unite, ...p }: Edite & { unite: string }) => (
  <Champ {...p}>{(a) => (
    <div className="relative">
      <input {...a} type="text" inputMode="decimal" value={valeur} onChange={(e) => changer(e.target.value)} className={`${CLASSE} pr-20 font-semibold`} />
      <span className="pointer-events-none absolute inset-y-0 right-4 grid place-items-center text-encre-2">{unite}</span>
    </div>
  )}</Champ>
)
/** Deux à quatre choix visibles d'un coup. */
export function Segments<T extends string>({ nom, label, valeur, changer, options }: { nom: string; label: string; valeur: T; changer: (v: T) => void; options: readonly (readonly [T, string])[] }) {
  return (
    <fieldset>
      <legend className="mb-1.5 font-semibold">{label}</legend>
      <div className="flex rounded-2xl bg-surface-2 p-1">
        {options.map(([v, t]) => (
          <label key={v} className="grid min-h-12 flex-1 cursor-pointer place-items-center rounded-xl px-1.5 text-center leading-tight font-semibold text-encre-2 has-checked:bg-marque has-checked:text-sur-marque has-focus-visible:outline-3 has-focus-visible:outline-sante">
            <input type="radio" name={nom} value={v} checked={valeur === v} onChange={() => changer(v)} className="sr-only" />{t}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
export const Case = ({ label, valeur, changer }: { label: string; valeur: boolean; changer: (v: boolean) => void }) => (
  <label className="flex min-h-13 cursor-pointer items-center justify-between gap-4 font-semibold">{label}
    <input type="checkbox" role="switch" checked={valeur} onChange={(e) => changer(e.target.checked)} className="relative h-8 w-14 shrink-0 cursor-pointer appearance-none rounded-full border-2 border-encre-2 bg-surface-2 transition-colors before:absolute before:top-1 before:left-1 before:size-5 before:rounded-full before:bg-encre-2 before:transition-transform checked:border-marque checked:bg-marque checked:before:translate-x-6 checked:before:bg-sur-marque" />
  </label>
)
export const BoutonFermer = ({ onClick }: { onClick: () => void }) => (
  <button type="button" onClick={onClick} aria-label="Fermer" className="appui grid size-12 place-items-center rounded-full"><X aria-hidden /></button>
)
