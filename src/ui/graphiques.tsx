import { useState } from 'react'
import { dateCourte, formater, joursEntre, moisLong } from '../domain/dates'
import { Carte, nombre, pluriel } from './base'

/** Courbe de poids d'un animal ou d'un lot. Toucher un point affiche sa valeur. */
export function CourbePoids({ pesees, gain }: { pesees: { date: string; grammes: number }[]; gain?: number | null }) {
  const [choisi, setChoisi] = useState(pesees.length - 1)
  const L = 320, H = 130, m = 14
  const duree = Math.max(1, joursEntre(pesees[0]!.date, pesees.at(-1)!.date))
  const poids = pesees.map((p) => p.grammes)
  const min = Math.min(...poids), ampl = Math.max(1, Math.max(...poids) - min)
  const pts = pesees.map((p) => ({ ...p, x: m + (joursEntre(pesees[0]!.date, p.date) / duree) * (L - 2 * m), y: H - m - ((p.grammes - min) / ampl) * (H - 2 * m - 8) }))
  const actif = pts[Math.min(choisi, pts.length - 1)]!
  return (
    <Carte>
      <p><span className="font-titre text-3xl font-bold tracking-tight">{nombre(actif.grammes)} g</span> <span className="text-encre-2">le {dateCourte(actif.date)}</span></p>
      <svg viewBox={`0 0 ${L} ${H}`} className="mt-2 w-full" role="img" aria-label={`Poids : ${pesees.map((p) => `${p.grammes} grammes le ${dateCourte(p.date)}`).join(', ')}`}>
        <line x1={m} x2={L - m} y1={H - m} y2={H - m} stroke="var(--ligne)" />
        <line x1={actif.x} x2={actif.x} y1={actif.y} y2={H - m} stroke="var(--marque)" strokeDasharray="3 4" />
        <polyline points={pts.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke="var(--marque)" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        {pts.map((p, i) => <g key={i} onClick={() => setChoisi(i)} onPointerEnter={() => setChoisi(i)}><rect x={p.x - 22} y={0} width={44} height={H} fill="transparent" /><circle cx={p.x} cy={p.y} r={p === actif ? 6.5 : 4.5} fill="var(--marque)" stroke="var(--surface)" strokeWidth={2} /></g>)}
      </svg>
      <p className="mt-1 text-encre-2">{typeof gain === 'number' ? <>Gain moyen : <strong className="text-encre">{nombre(gain)} g par jour</strong></> : `${pluriel(pesees.length, 'pesée')}`}</p>
    </Carte>
  )
}

/** Naissances par mois : une seule mesure, chiffrée sur chaque barre. */
export function BarresNaissances({ mois }: { mois: { mois: string; vivants: number; portees: number }[] }) {
  const max = Math.max(1, ...mois.map((x) => x.vivants))
  return (
    <Carte>
      <ul className="flex h-44 items-end gap-2">
        {mois.map((x) => (
          <li key={x.mois} title={`${moisLong(x.mois)} : ${pluriel(x.vivants, 'né vivant', 'nés vivants')}, ${pluriel(x.portees, 'portée')}`} className="flex h-full flex-1 flex-col items-center justify-end">
            <span className="font-semibold">{x.vivants}</span>
            <span className="w-full max-w-10 rounded-t bg-reproduction" style={{ height: `${(x.vivants / max) * 74}%` }} />
            <span className="w-full border-t border-ligne pt-1.5 text-center text-sm text-encre-2">{formater(x.mois, 'MMM')}</span>
          </li>
        ))}
      </ul>
    </Carte>
  )
}
