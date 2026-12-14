import { NOM_APP } from '../config'
import { TRACES_LOGO } from './logo-traces'

/** Symbole et nom. `trace` joue le dessin du logo, réservé à l'écran de bienvenue. */
export function Logo({ taille = 32, trace = false }: { taille?: number; trace?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 font-titre font-bold tracking-tight" style={{ fontSize: taille * 0.7 }}>
      <svg viewBox="0 0 64 64" width={taille} height={taille} fill="currentColor" aria-hidden className={trace ? 'logo-trace' : undefined}>
        {TRACES_LOGO.map((d) => <path key={d} d={d} pathLength={1} />)}
      </svg>
      {NOM_APP}
    </span>
  )
}
