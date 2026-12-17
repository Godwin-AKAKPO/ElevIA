import { AnimatePresence, useDragControls } from 'motion/react'
import * as m from 'motion/react-m'
import { lazy, Suspense, useEffect, useRef, type ReactNode } from 'react'
import { BoutonFermer } from './champs'
import { useFeuille } from './contexte'

const Contenu = lazy(() => import('../features/formulaires/Contenu'))

export function Panneau() {
  const { feuille, fermer } = useFeuille()
  return (
    <AnimatePresence>
      {feuille && (
        <Cadre key="panneau" fermer={fermer}>
          <Suspense fallback={<div className="h-64" />}><Contenu key={JSON.stringify(feuille)} feuille={feuille} /></Suspense>
        </Cadre>
      )}
    </AnimatePresence>
  )
}

function Cadre({ fermer, children }: { fermer: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const glisse = useDragControls()
  useEffect(() => {
    const d = ref.current!
    if (!d.open) d.showModal()
    document.documentElement.style.overflow = 'hidden'
    return () => { document.documentElement.style.overflow = '' }
  }, [])
  return (
    <m.dialog ref={ref} aria-label="Saisie" onCancel={(e) => { e.preventDefault(); fermer() }} className="fixed inset-0 z-30 m-0 size-full overflow-hidden bg-transparent text-encre backdrop:bg-transparent" exit={{ opacity: 1 }}>
      <m.div className="absolute inset-0 bg-[#04120c]/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={fermer} />
      <m.div
        className="absolute inset-x-0 bottom-0 mx-auto flex max-h-[92dvh] max-w-lg flex-col rounded-t-[2rem] bg-surface md:bottom-6 md:rounded-[2rem]"
        initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '110%' }} transition={{ type: 'spring', stiffness: 420, damping: 40 }}
        drag="y" dragControls={glisse} dragListener={false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 1 }}
        onDragEnd={(_, i) => { if (i.offset.y > 120 || i.velocity.y > 600) fermer() }}
      >
        <div onPointerDown={(e) => { if (!(e.target as Element).closest('button')) glisse.start(e) }} className="flex shrink-0 touch-none items-center justify-between py-1 pr-2 pl-14">
          <span className="mx-auto h-1.5 w-11 rounded-full bg-ligne" />
          <BoutonFermer onClick={fermer} />
        </div>
        <div className="overflow-y-auto overscroll-contain px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
      </m.div>
    </m.dialog>
  )
}
