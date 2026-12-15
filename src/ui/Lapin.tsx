import type { Robe } from '../data/schema'

export const ROBES: Record<Robe, { nom: string; poil: string; ombre: string }> = {
  blanc: { nom: 'Blanc', poil: '#fbfaf6', ombre: '#dcd8cd' },
  gris: { nom: 'Gris', poil: '#98a3a8', ombre: '#7b878d' },
  fauve: { nom: 'Fauve', poil: '#d3914c', ombre: '#b3743a' },
  brun: { nom: 'Brun', poil: '#80523a', ombre: '#643e2b' },
  noir: { nom: 'Noir', poil: '#3a4144', ombre: '#252a2c' },
  tachete: { nom: 'Tacheté', poil: '#fbfaf6', ombre: '#6b4a38' },
}

/** Portrait : les oreilles du logo, dans la robe de l'animal. */
export function Portrait({ robe, taille = 52 }: { robe: Robe; taille?: number }) {
  const { poil, ombre } = ROBES[robe]
  const sombre = robe === 'noir' || robe === 'brun'
  const oeil = sombre ? '#f4efe6' : '#23201d'
  return (
    <svg viewBox="0 0 64 64" width={taille} height={taille} aria-hidden className="shrink-0 rounded-[32%] bg-colline-2">
      <g transform="translate(4.5 5) scale(.86)">
        <path d="M29 38C17 34 11 21 15 4C28 9 34 24 29 38Z" fill={robe === 'tachete' ? ombre : poil} />
        <path d="M35 38C47 34 53 21 49 4C36 9 30 24 35 38Z" fill={poil} />
        <path d="M27 33C20 29 16 20 18 11C25 15 29 24 27 33Z" fill="#eaa7a4" opacity=".75" />
        <path d="M37 33C44 29 48 20 46 11C39 15 35 24 37 33Z" fill="#eaa7a4" opacity=".75" />
        <path d="M32 31C44 31 50 39 50 48C50 59 42 66 32 66C22 66 14 59 14 48C14 39 20 31 32 31Z" fill={poil} />
        {robe === 'tachete' && <path d="M32 31C22 31 15 37 14.2 46C18 51 26 50 28 43C29 38 30 34 32 31Z" fill={ombre} />}
        <ellipse cx="32" cy="57" rx="9.5" ry="7" fill={sombre ? ombre : '#fff'} opacity=".7" />
        <circle cx="23.5" cy="47" r="2.6" fill={robe === 'tachete' ? '#f4efe6' : oeil} /><circle cx="40.5" cy="47" r="2.6" fill={oeil} />
        <path d="M29.5 53.500H34.500L32 56.500Z" fill="#d97f83" />
      </g>
    </svg>
  )
}

/** Paysage de l'en-tête : soleil le jour, lune la nuit. Le sol se fond dans la page. */
export function Paysage({ nuit }: { nuit: boolean }) {
  const trefle = (x: number, y: number, s: number) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 0V-13" stroke="var(--colline-2)" strokeWidth="1.8" />
      <circle cx="-3.8" cy="-14" r="3.6" /><circle cx="3.8" cy="-14" r="3.6" /><circle cx="0" cy="-19" r="3.6" />
    </g>
  )
  return (
    <svg viewBox="0 0 400 150" preserveAspectRatio="xMaxYMax slice" className="absolute inset-x-0 bottom-0 h-48 w-full overflow-visible md:left-auto md:h-56 md:w-150" aria-hidden>
      {nuit
        ? <><path d="M352 -18A17 17 0 1 0 370 5A14 14 0 0 1 352 -18Z" fill="#f3efcf" /><g fill="#f3efcf" opacity=".7"><circle cx="306" cy="-8" r="1.4" /><circle cx="312" cy="30" r="1.1" /><circle cx="384" cy="44" r="1.3" /></g></>
        : <circle cx="356" cy="2" r="19" fill="var(--vif)" />}
      <path d="M150 150C200 92 262 74 312 84C352 92 380 80 400 70V150Z" fill="var(--colline)" />
      <path d="M0 150C90 112 170 134 240 118C310 101 360 108 400 116V150Z" fill="var(--colline-2)" />
      <g transform="translate(326 110)" fill="var(--sur-heros)">
        <path d="M13 -21C5 -27 -1 -37 1 -47C10 -43 17 -33 17 -22Z" /><path d="M18 -23C14 -33 15 -43 21 -50C27 -42 27 -31 22 -21Z" />
        <circle cx="-22" cy="-5" r="5.5" /><path d="M-21 3C-23 -14 -8 -23 5 -17C6 -25 14 -28 21 -25C29 -22 32 -15 28 -11C24 -8 18 -8 17 -6C18 -1 19 1 23 3Z" />
        <circle cx="21.5" cy="-18" r="1.6" fill="var(--heros)" />
      </g>
      <g fill="#ef8fbd">{trefle(368, 116, 0.9)}{trefle(384, 119, 0.65)}{trefle(276, 121, 0.6)}</g>
      <path d="M0 150V141C120 126 270 152 400 132V150Z" fill="var(--fond)" className="md:hidden" />
    </svg>
  )
}
