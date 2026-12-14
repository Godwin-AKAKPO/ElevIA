export type Theme = 'auto' | 'clair' | 'sombre'
const systeme = matchMedia('(prefers-color-scheme: dark)')
export const themeChoisi = (): Theme => (localStorage.getItem('theme') as Theme | null) ?? 'auto'
const appliquer = () => {
  const t = themeChoisi()
  document.documentElement.dataset.theme = t === 'auto' ? (systeme.matches ? 'sombre' : 'clair') : t
}
systeme.addEventListener('change', appliquer)
export function choisirTheme(t: Theme) {
  if (t === 'auto') localStorage.removeItem('theme')
  else localStorage.setItem('theme', t)
  appliquer()
}
