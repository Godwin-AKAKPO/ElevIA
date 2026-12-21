import { ajouterJours, dateCourte, dateLongue, joursEntre } from '../../domain/dates'
import { gestationEnCours } from '../../domain/reproduction'
import { Avis, Bouton, pluriel, Vide } from '../../ui/base'
import { Case, Choix, Compteur, DateChamp, entierPositif, Formulaire, Segments, Texte } from '../../ui/champs'
import { useActions, useElevage, useFeuille } from '../../ui/contexte'
import { datePassee, optionsLogement, ou } from './commun'

const nb = (v: string) => Number(v)
const introuvable = <p className="py-6 text-lg">Ce cycle n'existe plus.</p>

export function FormSaillie({ femelleId }: { femelleId?: string }) {
  const e = useElevage()
  const { agir } = useActions()
  const { fermer, ouvrir } = useFeuille()
  const femelles = e.actifs.filter((a) => a.sexe === 'F')
  const males = e.actifs.filter((a) => a.sexe === 'M')
  if (!femelles.length) return <Vide titre="Ajoutez d'abord une femelle" bouton={<Bouton onClick={() => ouvrir({ type: 'animal' })}>Ajouter un animal</Bouton>}>Une saillie se note sur la fiche d'une femelle.</Vide>
  // Les femelles disponibles d'abord : c'est presque toujours l'une d'elles.
  const rang = (id: string) => (['repos', 'allaitante', 'a-confirmer', 'gestante', 'jeune'] as string[]).indexOf(e.statuts(e.animal(id)!)[0]!)
  const triees = [...femelles].sort((a, b) => rang(a.id) - rang(b.id) || a.nom.localeCompare(b.nom))
  return (
    <Formulaire
      titre="Noter une saillie" cle={`saillie:${femelleId ?? ''}`} bouton="Enregistrer la saillie" apres={fermer}
      initial={{ femelle: femelleId ?? triees[0]!.id, male: males.length === 1 ? males[0]!.id : '', date: e.aujourdhui }}
      verifier={(v) => ({ date: datePassee(v.date, e.aujourdhui) })}
      enregistrer={(v) => agir(`Saillie de ${e.nomAnimal(v.femelle)} enregistrée`, async (w) => {
        // Une seule gestation à la fois : la plus ancienne se termine quand la suivante commence.
        const ouvert = e.cyclesDe(v.femelle).find((c) => gestationEnCours(c, e.aujourdhui))
        const anterieure = ouvert && v.date < ouvert.saillie
        if (ouvert && !anterieure) await w.modifier('cycles', ouvert.id, { echecLe: v.date })
        await w.creer('cycles', { femelleId: v.femelle, maleId: ou(v.male), saillie: v.date, echecLe: anterieure ? ouvert.saillie : undefined })
      })}
    >
      {(v, set) => {
        const f = e.animal(v.femelle)
        const m = e.animal(v.male)
        const lien = e.parente(f, m)
        const s = f ? e.statuts(f) : []
        return (
          <>
            <Choix nom="femelle" label="Femelle" valeur={v.femelle} changer={(x) => set('femelle', x)} options={triees.map((a) => [a.id, a.nom] as const)} />
            <Choix nom="male" label="Mâle" valeur={v.male} changer={(x) => set('male', x)} options={[['', males.length ? 'Non précisé' : 'Aucun mâle enregistré'], ...males.map((a) => [a.id, a.nom] as const)]} />
            <DateChamp nom="date" label="Date de la saillie" valeur={v.date} changer={(x) => set('date', x)} max={e.aujourdhui} />
            {v.date && <Avis>Mise bas prévue {dateLongue(ajouterJours(v.date, e.p.miseBasApresSaillie))}. Palpation à faire {dateLongue(ajouterJours(v.date, e.p.palpationApresSaillie))}.</Avis>}
            {s.includes('gestante') && <Avis ton="urgent">{f!.nom} est déjà notée gestante. Si vous continuez, la gestation en cours sera considérée comme perdue.</Avis>}
            {s.includes('a-confirmer') && <Avis ton="attention">{f!.nom} a déjà une saillie à confirmer. Celle-ci la remplacera.</Avis>}
            {f && !e.enAge(f, v.date || e.aujourdhui) && <Avis ton="attention">{f.nom} a moins de {e.p.premiereSaillieFemelle} mois. Attendre protège sa santé.</Avis>}
            {m && !e.enAge(m, v.date || e.aujourdhui) && <Avis ton="attention">{m.nom} a moins de {e.p.premiereSaillieMale} mois.</Avis>}
            {lien && <Avis ton="attention">Animaux apparentés : {lien}. Mieux vaut choisir un autre mâle.</Avis>}
          </>
        )
      }}
    </Formulaire>
  )
}

export function FormPalpation({ cycleId }: { cycleId: string }) {
  const e = useElevage()
  const { agir } = useActions()
  const { fermer } = useFeuille()
  const c = e.etat.cycles.find((x) => x.id === cycleId)
  if (!c) return introuvable
  const nom = e.nomAnimal(c.femelleId)
  return (
    <Formulaire
      titre={`Palpation de ${nom}`} cle={`palpation:${cycleId}`} bouton="Enregistrer le résultat" apres={fermer}
      initial={{ resultat: 'oui' as string, date: e.aujourdhui }}
      verifier={(v) => ({ date: datePassee(v.date, e.aujourdhui) ?? (v.date < c.saillie && 'La palpation ne peut pas précéder la saillie.') })}
      enregistrer={(v) => agir(v.resultat === 'oui' ? `${nom} est gestante` : `${nom} n'est pas gestante`, (w) => w.modifier('cycles', c.id, { palpation: { date: v.date, positive: v.resultat === 'oui' } }))}
    >
      {(v, set) => (
        <>
          <p className="text-encre-2">Saillie du {dateCourte(c.saillie)}, il y a {pluriel(joursEntre(c.saillie, e.aujourdhui), 'jour')}.</p>
          <Segments nom="resultat" label="Avez-vous senti des petits ?" valeur={v.resultat} changer={(x) => set('resultat', x)} options={[['oui', 'Oui, gestante'], ['non', 'Non, rien']]} />
          <DateChamp nom="date" label="Date" valeur={v.date} changer={(x) => set('date', x)} max={e.aujourdhui} />
          <Avis>{v.resultat === 'oui' ? `Mise bas prévue ${dateLongue(ajouterJours(c.saillie, e.p.miseBasApresSaillie))}.` : 'La gestation sera annulée et une nouvelle saillie vous sera proposée.'}</Avis>
        </>
      )}
    </Formulaire>
  )
}

export function FormMiseBas({ cycleId }: { cycleId?: string }) {
  const e = useElevage()
  const { agir } = useActions()
  const { fermer, ouvrir } = useFeuille()
  const enCours = e.etat.cycles.filter((c) => gestationEnCours(c, e.aujourdhui) && e.animal(c.femelleId)?.statut === 'actif').sort((a, b) => a.saillie.localeCompare(b.saillie))
  if (!enCours.length) return <Vide titre="Aucune gestation en cours" bouton={<Bouton onClick={() => ouvrir({ type: 'saillie' })}>Noter une saillie</Bouton>}>Notez d'abord la saillie, même après coup. La mise bas s'y rattache.</Vide>
  return (
    <Formulaire
      titre="Noter une mise bas" cle={`misebas:${cycleId ?? ''}`} bouton="Enregistrer" apres={fermer}
      initial={{ cycle: enCours.some((c) => c.id === cycleId) ? cycleId! : enCours[0]!.id, issue: 'oui' as string, date: e.aujourdhui, vivants: '', morts: '0' }}
      verifier={(v) => {
        const c = enCours.find((x) => x.id === v.cycle)
        return {
          date: datePassee(v.date, e.aujourdhui) ?? (c && v.date <= c.saillie && 'La mise bas doit venir après la saillie.'),
          vivants: v.issue === 'oui' && !entierPositif(v.vivants) && 'Indiquez le nombre de petits vivants, même 0.',
          morts: v.issue === 'oui' && !entierPositif(v.morts) && 'Indiquez un nombre entier, même 0.',
        }
      }}
      enregistrer={(v) => {
        const nom = e.nomAnimal(enCours.find((x) => x.id === v.cycle)?.femelleId)
        return v.issue === 'oui'
          ? agir(`${nom} : ${pluriel(nb(v.vivants), 'petit vivant', 'petits vivants')}`, (w) => w.modifier('cycles', v.cycle, { miseBas: { date: v.date, vivants: nb(v.vivants), morts: nb(v.morts) } }))
          : agir(`${nom} : pas de naissance`, (w) => w.modifier('cycles', v.cycle, { echecLe: v.date }))
      }}
    >
      {(v, set) => {
        const c = enCours.find((x) => x.id === v.cycle)
        const jours = c && v.date ? joursEntre(c.saillie, v.date) : 0
        const ecart = Math.abs(jours - e.p.miseBasApresSaillie)
        return (
          <>
            <Choix nom="cycle" label="Femelle" valeur={v.cycle} changer={(x) => set('cycle', x)} options={enCours.map((x) => [x.id, `${e.nomAnimal(x.femelleId)}, jour ${joursEntre(x.saillie, e.aujourdhui)}`] as const)} />
            <Segments nom="issue" label="Y a-t-il eu une naissance ?" valeur={v.issue} changer={(x) => set('issue', x)} options={[['oui', 'Oui'], ['non', 'Non, rien']]} />
            <DateChamp nom="date" label={v.issue === 'oui' ? 'Date de la mise bas' : 'Date du constat'} valeur={v.date} changer={(x) => set('date', x)} max={e.aujourdhui} />
            {v.issue === 'oui' ? (
              <>
                <Compteur nom="vivants" label="Petits vivants" valeur={v.vivants} changer={(x) => set('vivants', x)} />
                <Compteur nom="morts" label="Mort-nés" valeur={v.morts} changer={(x) => set('morts', x)} />
                {jours > 0 && ecart > e.p.toleranceMiseBas + 2 && <Avis ton="attention">Cette date donne {pluriel(jours, 'jour')} de gestation au lieu de {e.p.miseBasApresSaillie}. Vérifiez la date.</Avis>}
              </>
            ) : <Avis>La gestation sera close et une nouvelle saillie vous sera proposée.</Avis>}
          </>
        )
      }}
    </Formulaire>
  )
}

export function FormSevrage({ cycleId }: { cycleId: string }) {
  const e = useElevage()
  const { agir } = useActions()
  const { fermer } = useFeuille()
  const c = e.etat.cycles.find((x) => x.id === cycleId)
  if (!c?.miseBas) return introuvable
  const mb = c.miseBas
  const nom = e.nomAnimal(c.femelleId)
  const vivants = e.petitsSousLaMere(c)
  const parcs = e.etat.logements.filter((l) => l.type === 'engraissement' && !l.vide)
  return (
    <Formulaire
      titre={`Sevrage, portée de ${nom}`} cle={`sevrage:${cycleId}`} bouton="Enregistrer le sevrage" apres={fermer}
      initial={{ sevres: String(vivants), date: e.aujourdhui, lot: true as boolean, nomLot: `Lot ${nom}`, logement: parcs[0]?.id ?? '' }}
      verifier={(v) => ({
        date: datePassee(v.date, e.aujourdhui) ?? (v.date <= mb.date && 'Le sevrage doit venir après la mise bas.'),
        sevres: !entierPositif(v.sevres) && 'Indiquez le nombre de petits sevrés, même 0.',
        nomLot: v.lot && nb(v.sevres) > 0 && !v.nomLot.trim() && 'Donnez un nom au lot.',
      })}
      enregistrer={(v) => agir(`${pluriel(nb(v.sevres), 'petit sevré', 'petits sevrés')}`, async (w) => {
        const femelle = e.animal(c.femelleId)
        const lotId = v.lot && nb(v.sevres) > 0
          ? await w.creer('lots', { nom: v.nomLot.trim(), debut: v.date, naissance: mb.date, effectif: nb(v.sevres), race: femelle?.race ?? '', sexe: 'mixte', objectif: 'engraissement', logementId: ou(v.logement), cycleId: c.id })
          : undefined
        await w.modifier('cycles', c.id, { sevrage: { date: v.date, sevres: nb(v.sevres), lotId } })
      })}
    >
      {(v, set) => (
        <>
          <p className="text-encre-2">Nés le {dateCourte(mb.date)}, {pluriel(joursEntre(mb.date, e.aujourdhui), 'jour')}. {pluriel(vivants, 'petit')} sous la mère.</p>
          <Compteur nom="sevres" label="Petits sevrés" valeur={v.sevres} changer={(x) => set('sevres', x)} />
          {nb(v.sevres) > vivants && <Avis ton="attention">C'est plus que les {vivants} petits connus. Normal seulement si {nom} en a adopté.</Avis>}
          {nb(v.sevres) < vivants && <Avis ton="attention">{pluriel(vivants - nb(v.sevres), 'petit manquant', 'petits manquants')} : compté dans la mortalité avant sevrage.</Avis>}
          <DateChamp nom="date" label="Date" valeur={v.date} changer={(x) => set('date', x)} max={e.aujourdhui} />
          <Case label="Créer un lot d'engraissement" valeur={v.lot} changer={(x) => set('lot', x)} />
          {v.lot ? (
            <>
              <Texte nom="nomLot" label="Nom du lot" valeur={v.nomLot} changer={(x) => set('nomLot', x)} />
              <Choix nom="logement" label="Logement" valeur={v.logement} changer={(x) => set('logement', x)} options={optionsLogement(e)} />
            </>
          ) : <Avis ton="attention">Sans lot, ces petits ne seront plus comptés dans l'élevage. Choisissez cette option s'ils partent tout de suite.</Avis>}
        </>
      )}
    </Formulaire>
  )
}
