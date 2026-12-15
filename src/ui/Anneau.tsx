import * as m from 'motion/react-m'

/** Anneau de gestation : le jour actuel sur la durée prévue. */
export function Anneau({ jour, duree, avancement }: { jour: number; duree: number; avancement: number }) {
  return (
    <div role="img" aria-label={`Jour ${jour} sur ${duree}`} className="relative grid size-18 shrink-0 place-items-center">
      <svg viewBox="0 0 72 72" className="absolute inset-0 -rotate-90" fill="none" strokeWidth={7}>
        <circle cx={36} cy={36} r={31} stroke="var(--reproduction-doux)" />
        <m.circle cx={36} cy={36} r={31} stroke="var(--reproduction)" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: avancement }} transition={{ duration: 0.3, ease: 'easeOut' }} />
      </svg>
      <span className="text-center leading-none">
        <span className="block font-titre text-2xl font-bold">{jour}</span>
        <span className="text-xs text-encre-2">sur {duree}</span>
      </span>
    </div>
  )
}
