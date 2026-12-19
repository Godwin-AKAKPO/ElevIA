import { useSyncExternalStore } from 'react'

interface Invite extends Event { prompt: () => Promise<unknown> }
let invite: Invite | null = null
const abonnes = new Set<() => void>()
const prevenir = () => abonnes.forEach((f) => f())
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); invite = e as Invite; prevenir() })
addEventListener('appinstalled', () => { invite = null; prevenir() })

export const estInstallee = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
export const estIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
export function useInstallation() {
  const i = useSyncExternalStore((f) => { abonnes.add(f); return () => abonnes.delete(f) }, () => invite)
  return i && (() => { void i.prompt(); invite = null; prevenir() })
}
