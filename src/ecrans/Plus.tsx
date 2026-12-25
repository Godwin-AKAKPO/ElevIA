import { ChartNoAxesColumn, Download, House, Pill, Settings, Sparkles, Syringe, Wheat, type LucideIcon } from 'lucide-react'
import { LigneLien, Liste, Page, Section } from '../ui/base'
import { NOM_APP } from '../config'

const Icone = ({ I, teinte }: { I: LucideIcon; teinte: string }) => <span className={`grid size-11 place-items-center rounded-2xl ${teinte}`}><I size={21} aria-hidden /></span>
const GROUPES = [
  ['Gérer', [
    ['/plus/alimentation', 'Alimentation', 'Rations et stock', Wheat, 'bg-alimentation-doux text-alimentation'], ['/plus/sante', 'Santé', 'Vaccins, traitements, rappels', Syringe, 'bg-sante-doux text-sante'],
    ['/plus/hygiene', 'Hygiène', 'Nettoyage et désinfection', Sparkles, 'bg-hygiene-doux text-hygiene'], ['/plus/logement', 'Logement', 'Places et vide sanitaire', House, 'bg-marque-doux text-marque'],
    ['/plus/produits', 'Produits', 'Rôle, dose, fréquence', Pill, 'bg-reproduction-doux text-reproduction'],
  ]],
  ['Comprendre', [['/plus/statistiques', 'Performances', 'Naissances, pertes, croissance', ChartNoAxesColumn, 'bg-marque-doux text-marque']]],
  ['Application', [['/plus/sauvegarde', 'Sauvegarde', 'Copier ou retrouver vos données', Download, 'bg-surface-2 text-encre'], ['/plus/reglages', 'Réglages', "Nom, thème, durées d'élevage", Settings, 'bg-surface-2 text-encre']]],
] as const
export default function Plus() {
  return (
    <Page titre="Plus">
      {GROUPES.map(([titre, liens]) => <Section key={titre} titre={titre}><Liste>{liens.map(([to, nom, detail, I, teinte]) => <li key={to}><LigneLien to={to} titre={nom} detail={detail} icone={<Icone I={I} teinte={teinte} />} /></li>)}</Liste></Section>)}
      <p className="mt-8 text-center text-sm text-encre-2">{NOM_APP}, première version. Vos données restent sur ce téléphone.</p>
    </Page>
  )
}
