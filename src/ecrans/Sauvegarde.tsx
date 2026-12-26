import { useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { db, executer, remplacerTout } from '../data/db'
import { creerFichier, lireFichier } from '../data/sauvegarde'
import { dateCourte } from '../domain/dates'
import { Avis, Bouton, Carte, Page, pluriel, Section } from '../ui/base'
import { useActions, useElevage } from '../ui/contexte'
import { telecharger } from '../ui/ics'

type Lu = ReturnType<typeof lireFichier>
export default function Sauvegarde() {
  const e = useElevage()
  const { dire } = useActions()
  const naviguer = useNavigate()
  const { pathname } = useLocation()
  const fichier = useRef<HTMLInputElement>(null)
  const [lu, setLu] = useState<Lu | null>(null)
  const [effacer, setEffacer] = useState(false)
  const existe = !!e.reglages
  const derniere = e.reglages?.derniereSauvegarde

  const enregistrer = async () => {
    const nom = `elevage-${e.aujourdhui}.json`
    try {
      // La date est écrite avant la copie, pour que le fichier la contienne aussi.
      const annuler = await executer((w) => w.modifier('reglages', 'reglages', { derniereSauvegarde: e.aujourdhui }))
      const contenu = await creerFichier(e.aujourdhui)
      const f = new File([contenu], nom, { type: 'application/json' })
      if (navigator.canShare?.({ files: [f] })) {
        try { await navigator.share({ files: [f], title: nom }) } catch (err) {
          if ((err as Error).name === 'AbortError') { await annuler(); return }
          telecharger(nom, contenu, 'application/json')
        }
      } else telecharger(nom, contenu, 'application/json')
      dire('Sauvegarde créée')
    } catch { dire("La sauvegarde a échoué. Réessayez.", true) }
  }
  const choisir = async (f?: File) => {
    if (!f) return
    try { setLu(lireFichier(await f.text())) } catch (err) { setLu(null); dire((err as Error).message, true) }
    if (fichier.current) fichier.current.value = ''
  }
  if (existe && pathname === '/restaurer') return <Navigate to="/" replace />
  return (
    <Page titre={existe ? 'Sauvegarde' : 'Retrouver mon élevage'} retour={existe ? '/plus' : '/bienvenue'}>
      {existe && <Section><Carte>
        <h2 className="text-xl font-bold">{derniere ? `Dernière copie le ${dateCourte(derniere)}` : 'Aucune copie pour le moment'}</h2>
        <p className="mt-1 mb-5 text-encre-2">Vos données sont seulement sur ce téléphone. Gardez une copie ailleurs : envoyez-la-vous par WhatsApp ou e-mail, ou sur un ordinateur.</p>
        <Bouton onClick={enregistrer}>Créer une sauvegarde</Bouton>
      </Carte></Section>}
      <Section titre={existe ? 'Retrouver une sauvegarde' : undefined}><Carte>
        <input ref={fichier} type="file" accept=".json,application/json" onChange={(x) => choisir(x.target.files?.[0])} className="sr-only" id="fichier" aria-label="Fichier de sauvegarde" tabIndex={-1} />
        {lu ? (
          <div className="space-y-4">
            <p className="text-lg"><strong>{lu.donnees.reglages[0]!.nomElevage}</strong>, sauvegarde du {dateCourte(lu.date)} : {pluriel(lu.donnees.animaux.filter((a) => a.deletedAt === null).length, 'reproducteur')} et {pluriel(lu.donnees.lots.filter((l) => l.deletedAt === null).length, 'lot')}.</p>
            {existe && <Avis ton="urgent">Elle remplacera tout ce qui est dans l'application. Ce sera définitif.</Avis>}
            <Bouton genre={existe ? 'danger' : 'plein'} onClick={async () => { try { await remplacerTout(lu.donnees); if (existe) await naviguer('/', { replace: true }); dire('Sauvegarde restaurée') } catch { dire("La restauration a échoué. Vos données n'ont pas changé.", true) } }}>{existe ? 'Remplacer par cette sauvegarde' : 'Utiliser cette sauvegarde'}</Bouton>
            <Bouton genre="doux" onClick={() => setLu(null)}>Ne rien changer</Bouton>
          </div>
        ) : <><p className="mb-5 text-encre-2">Choisissez le fichier « elevage-….json » créé par l'application. Vous verrez son contenu avant de confirmer.</p><Bouton genre="doux" onClick={() => fichier.current?.click()}>Choisir un fichier</Bouton></>}
      </Carte></Section>
      {existe && <Section titre="Repartir de zéro"><Carte>
        {effacer ? <div className="space-y-3"><Avis ton="urgent">Tous les animaux, dates et soins seront effacés définitivement.</Avis><Bouton genre="danger" onClick={async () => { try { await Promise.all(db.tables.map((t) => t.clear())) } catch { dire("L'effacement a échoué. Réessayez.", true) } }}>Tout effacer définitivement</Bouton><Bouton genre="doux" onClick={() => setEffacer(false)}>Garder mes données</Bouton></div>
          : <><p className="mb-4 text-encre-2">Efface toutes les données de ce téléphone.</p><Bouton genre="doux" onClick={() => setEffacer(true)}>Effacer mon élevage</Bouton></>}
      </Carte></Section>}
    </Page>
  )
}
