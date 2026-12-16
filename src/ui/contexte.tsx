import { useLiveQuery } from 'dexie-react-hooks'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { executer, lireEtat, type Ecriture } from '../data/db'
import type { Categorie } from '../data/schema'
import { ajouterJours, versJour } from '../domain/dates'
import { creerElevage, type Elevage, type TacheAgenda } from '../domain/elevage'

type CiblePesee = { type: 'animal' | 'lot'; id: string }
export type Feuille =
  | { type: 'menu' }
  | { type: 'animal' | 'lot' | 'logement' | 'produit' | 'aliment'; id?: string }
  | { type: 'saillie'; femelleId?: string }
  | { type: 'palpation' | 'sevrage'; cycleId: string }
  | { type: 'misebas'; cycleId?: string }
  | { type: 'soin'; cible?: string; produitId?: string }
  | { type: 'pesee'; cible?: CiblePesee }
  | { type: 'perte'; cible?: string }
  | { type: 'mouvement'; alimentId?: string }
  | { type: 'tache'; categorie?: Categorie; titre?: string; repeteJours?: number }
  | { type: 'vide'; id: string }
  | { type: 'echeance'; cle: string }

interface Message { id: number; texte: string; erreur?: boolean; annuler?: () => Promise<void> }
interface Contexte {
  message: Message | null
  effacerMessage: () => void
  dire: (texte: string, erreur?: boolean) => void
  /** Écrit, confirme, et propose d'annuler. Renvoie faux en cas d'échec. */
  agir: (texte: string, ecrire: (e: Ecriture) => Promise<unknown>) => Promise<boolean>
}
const CtxElevage = createContext<Elevage | null>(null)
const CtxActions = createContext<Contexte | null>(null)

function useAujourdhui() {
  const [jour, setJour] = useState(() => versJour(new Date()))
  useEffect(() => {
    const verifier = () => setJour(versJour(new Date()))
    const minuteur = setInterval(verifier, 60_000)
    document.addEventListener('visibilitychange', verifier)
    return () => { clearInterval(minuteur); document.removeEventListener('visibilitychange', verifier) }
  }, [])
  return jour
}

let compteur = 0
export function Fournisseur({ children }: { children: ReactNode }) {
  const aujourdhui = useAujourdhui()
  const etat = useLiveQuery(lireEtat)
  const elevage = useMemo(() => (etat ? creerElevage(etat, aujourdhui) : null), [etat, aujourdhui])
  const [message, setMessage] = useState<Message | null>(null)
  const effacerMessage = useCallback(() => setMessage(null), [])
  const dire = useCallback((texte: string, erreur = false) => setMessage({ id: ++compteur, texte, erreur }), [])
  const agir = useCallback<Contexte['agir']>(async (texte, ecrire) => {
    try {
      const annuler = await executer(ecrire)
      setMessage({ id: ++compteur, texte, annuler })
      // Première saisie utile : on demande au navigateur de ne pas effacer les données tout seul.
      if (!localStorage.getItem('premiere-action')) {
        localStorage.setItem('premiere-action', '1')
        void navigator.storage?.persist?.()
      }
      return true
    } catch (e) {
      console.error(e)
      dire("L'enregistrement a échoué. Vérifiez l'espace libre du téléphone, puis réessayez.", true)
      return false
    }
  }, [dire])

  useEffect(() => {
    if (!message) return
    const minuteur = setTimeout(effacerMessage, message.erreur ? 9000 : 6000)
    return () => clearTimeout(minuteur)
  }, [message, effacerMessage])

  useEffect(() => {
    if (!elevage?.reglages) return
    const n = elevage.agenda().filter((t) => t.date <= aujourdhui && !t.conseil).length
    void (n ? navigator.setAppBadge?.(n) : navigator.clearAppBadge?.())?.catch(() => {})
  }, [elevage, aujourdhui])

  const actions = useMemo(() => ({ message, effacerMessage, dire, agir }), [message, effacerMessage, dire, agir])
  if (!elevage) return null
  return <CtxElevage value={elevage}><CtxActions value={actions}>{children}</CtxActions></CtxElevage>
}
export const useElevage = () => useContext(CtxElevage)!
export const useActions = () => useContext(CtxActions)!

/** Le panneau ouvert vit dans l'historique : le bouton retour du téléphone le ferme. */
export function useFeuille() {
  const { state, pathname, search } = useLocation()
  const naviguer = useNavigate()
  const feuille = ((state as { feuille?: Feuille } | null)?.feuille ?? null) as Feuille | null
  return {
    feuille,
    ouvrir: (f: Feuille) => naviguer(pathname + search, { state: { feuille: f }, replace: !!feuille, preventScrollReset: true }),
    fermer: () => naviguer(-1),
  }
}

export const demandeSaisie = (t: TacheAgenda) => ['palpation', 'mise-bas', 'saillie', 'sevrage'].includes(t.type)

/** Termine une tâche, ou ouvre la saisie quand le résultat compte. */
export function useTraiter() {
  const e = useElevage()
  const { agir } = useActions()
  const { ouvrir } = useFeuille()
  const j = e.aujourdhui
  return (t: TacheAgenda) => {
    switch (t.type) {
      case 'palpation': return ouvrir({ type: 'palpation', cycleId: t.sourceId })
      case 'mise-bas': return ouvrir({ type: 'misebas', cycleId: t.sourceId })
      case 'sevrage': return ouvrir({ type: 'sevrage', cycleId: t.sourceId })
      case 'saillie': return ouvrir({ type: 'saillie', femelleId: t.animalId })
      case 'pose-nid': return agir('Boîte à nid posée', (w) => w.modifier('cycles', t.sourceId, { nidPoseLe: j }))
      case 'retrait-nid': return agir('Boîte à nid retirée', (w) => w.modifier('cycles', t.sourceId, { nidRetireLe: j }))
      case 'fin-vide': return agir('Vide sanitaire terminé', (w) => w.modifier('logements', t.sourceId, { vide: undefined }))
      case 'soin': {
        const s = e.etat.soins.find((x) => x.id === t.sourceId)!
        return agir(s.repeteJours ? `Fait. Rappel dans ${s.repeteJours} jours` : 'Soin enregistré', async (w) => {
          await w.modifier('soins', s.id, { faitLe: j })
          if (s.repeteJours) {
            await w.creer('soins', { type: s.type, nom: s.nom, produitId: s.produitId, cible: s.cible, attenteJours: s.attenteJours, repeteJours: s.repeteJours, note: s.note, date: ajouterJours(j, s.repeteJours) })
          }
        })
      }
      case 'manuelle': {
        const m = e.etat.taches.find((x) => x.id === t.sourceId)!
        return agir('Tâche terminée', async (w) => {
          await w.modifier('taches', m.id, { faites: [...m.faites, j], terminee: !m.repeteJours, date: m.repeteJours ? ajouterJours(j, m.repeteJours) : m.date })
          // Un report ne vaut que pour cette fois.
          if (e.etat.reports.some((r) => r.id === m.id)) await w.supprimer('reports', m.id)
        })
      }
    }
  }
}
