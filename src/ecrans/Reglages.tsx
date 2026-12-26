import { useState } from 'react'
import type { ParametresLapin } from '../domain/species/lapin'
import { Bouton, Carte, Liste, nombre, Page, Section } from '../ui/base'
import { lireNombre, Segments } from '../ui/champs'
import { useActions, useElevage } from '../ui/contexte'
import { choisirTheme, themeChoisi } from '../ui/theme'

const GROUPES: [string, [keyof ParametresLapin, string, string][]][] = [
  ['Après la saillie', [['palpationApresSaillie', 'Palpation', 'jours'], ['boiteANidApresSaillie', 'Boîte à nid', 'jours'], ['miseBasApresSaillie', 'Mise bas', 'jours'], ['toleranceMiseBas', 'Écart normal autour de la mise bas', 'jours']]],
  ['Après la mise bas', [['saillieApresMiseBas', 'Nouvelle saillie', 'jours'], ['retraitNidApresMiseBas', 'Retrait du nid', 'jours'], ['sevrageApresMiseBas', 'Sevrage', 'jours']]],
  ['Âges', [['premiereSaillieFemelle', 'Première saillie, femelle', 'mois'], ['premiereSaillieMale', 'Première saillie, mâle', 'mois'], ['debutCroissance', "Aliment croissance, à partir de", 'jours'], ['debutFinition', 'Aliment finition, à partir de', 'jours']]],
  ['Place', [['surfaceParReproducteur', 'Par reproducteur', 'm²'], ['densiteEngraissement', 'Engraissement', 'par m²']]],
]
const ENTIERS = (k: keyof ParametresLapin) => k !== 'surfaceParReproducteur' && k !== 'densiteEngraissement'

export default function Reglages() {
  const e = useElevage()
  const { agir, dire } = useActions()
  const [theme, setTheme] = useState(themeChoisi)
  const modifies = Object.keys(e.reglages!.parametres).length > 0
  const changer = (k: keyof ParametresLapin, champ: HTMLInputElement) => {
    const n = lireNombre(champ.value)
    if (n === e.p[k]) return
    if (n === null || n <= 0 || n > 400 || (ENTIERS(k) && !Number.isInteger(n))) { champ.value = nombre(e.p[k], 2); dire(ENTIERS(k) ? 'Indiquez un nombre entier, plus grand que 0.' : 'Indiquez un nombre plus grand que 0.', true); return }
    void agir('Réglage enregistré, dates recalculées', (w) => w.modifier('reglages', 'reglages', { parametres: { ...e.reglages!.parametres, [k]: n } }))
  }
  return (
    <Page titre="Réglages" retour="/plus">
      <Section><Carte className="space-y-5">
        <label className="block font-semibold">Nom de l'élevage
          <input key={e.reglages!.nomElevage} defaultValue={e.reglages!.nomElevage} onBlur={(x) => { const n = x.target.value.trim(); if (n && n !== e.reglages!.nomElevage) void agir('Nom enregistré', (w) => w.modifier('reglages', 'reglages', { nomElevage: n })) }} className="mt-1.5 min-h-13 w-full rounded-2xl bg-surface-2 px-4 font-normal" /></label>
        <Segments nom="theme" label="Apparence" valeur={theme} changer={(t) => { choisirTheme(t); setTheme(t) }} options={[['auto', 'Automatique'], ['clair', 'Clair'], ['sombre', 'Sombre']]} />
      </Carte></Section>
      <p className="mt-7 px-1 text-encre-2">Les durées ci-dessous sont indicatives. Faites-les valider par un vétérinaire ou un technicien. Un changement recalcule aussitôt les dates à venir.</p>
      {GROUPES.map(([titre, champs]) => (
        <Section key={titre} titre={titre}><Liste>{champs.map(([k, nom, unite]) => (
          <li key={k}><label className="flex min-h-16 items-center justify-between gap-3 px-4 py-2"><span className="font-medium">{nom}</span><span className="flex shrink-0 items-center gap-2">
            <input key={e.p[k]} type="text" inputMode="decimal" defaultValue={nombre(e.p[k], 2)} onBlur={(x) => changer(k, x.target)} onKeyDown={(x) => x.key === 'Enter' && x.currentTarget.blur()} className="min-h-12 w-18 rounded-xl bg-surface-2 text-center font-bold" /><span className="w-13 text-encre-2">{unite}</span></span></label></li>
        ))}</Liste></Section>
      ))}
      {modifies && <div className="mt-6"><Bouton genre="doux" onClick={() => agir("Valeurs d'origine rétablies", (w) => w.modifier('reglages', 'reglages', { parametres: {} }))}>Rétablir les valeurs d'origine</Bouton></div>}
    </Page>
  )
}
