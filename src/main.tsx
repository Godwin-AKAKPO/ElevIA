import '@fontsource-variable/bricolage-grotesque'
import '@fontsource-variable/figtree'
import { LazyMotion, MotionConfig } from 'motion/react'
import { StrictMode, type ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, Navigate, Outlet, useRouteError } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { Accueil } from './ecrans/Accueil'
import './styles.css'
import { Fournisseur } from './ui/contexte'
import { Coquille } from './ui/Coquille'
import './ui/installation'
import './ui/theme'

// Chargées juste après le premier affichage, pour ne pas le retarder.
const animations = () => import('./ui/animations').then((x) => x.default)
const ecran = (charger: () => Promise<ComponentType>) => ({ lazy: async () => ({ Component: await charger() }) })
const gestion = (nom: 'Alimentation' | 'Sante' | 'Hygiene' | 'Logements' | 'Produits') => ecran(async () => (await import('./ecrans/Gestion'))[nom])
const sauvegarde = ecran(async () => (await import('./ecrans/Sauvegarde')).default)

function Panne() {
  console.error(useRouteError())
  return (
    <main className="mx-auto max-w-lg p-6 pt-20 text-center"><h1 className="text-3xl font-bold">Cet écran ne s'ouvre pas</h1><p className="mt-2 text-lg">Vos données sont toujours enregistrées. Rechargez l'application.</p>
      <button type="button" onClick={() => location.assign('/')} className="mt-6 min-h-13 rounded-2xl bg-marque px-8 text-lg font-semibold text-sur-marque">Recharger</button></main>
  )
}

const routeur = createBrowserRouter([{
  element: <Fournisseur><Outlet /></Fournisseur>, errorElement: <Panne />, hydrateFallbackElement: <></>,
  children: [
    { path: '/bienvenue', ...ecran(async () => (await import('./ecrans/Bienvenue')).default) },
    { path: '/restaurer', ...sauvegarde },
    {
      element: <Coquille />,
      children: [
        { path: '/', element: <Accueil /> },
        { path: '/animaux', ...ecran(async () => (await import('./ecrans/Animaux')).default) },
        { path: '/animaux/:id', ...ecran(async () => (await import('./ecrans/Fiche')).FicheAnimal) },
        { path: '/lots/:id', ...ecran(async () => (await import('./ecrans/Fiche')).FicheLot) },
        { path: '/agenda', ...ecran(async () => (await import('./ecrans/Agenda')).default) },
        { path: '/plus', ...ecran(async () => (await import('./ecrans/Plus')).default) },
        { path: '/plus/alimentation', ...gestion('Alimentation') },
        { path: '/plus/sante', ...gestion('Sante') },
        { path: '/plus/hygiene', ...gestion('Hygiene') },
        { path: '/plus/logement', ...gestion('Logements') },
        { path: '/plus/produits', ...gestion('Produits') },
        { path: '/plus/statistiques', ...ecran(async () => (await import('./ecrans/Statistiques')).default) },
        { path: '/plus/reglages', ...ecran(async () => (await import('./ecrans/Reglages')).default) },
        { path: '/plus/sauvegarde', ...sauvegarde },
        { path: '*', element: <Navigate to="/" replace /> },
      ],
    },
  ],
}])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LazyMotion features={animations} strict>
      <MotionConfig reducedMotion="user"><RouterProvider router={routeur} /></MotionConfig>
    </LazyMotion>
  </StrictMode>,
)
