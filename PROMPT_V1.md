# Prompt : première version de l'application d'élevage (PWA)

Lis d'abord `Specification_Appli_Elevage.pdf` en entier. C'est la référence fonctionnelle. Si ce prompt et la spécification se contredisent, ce prompt l'emporte.

## 1. Objectif

Construis la V1 d'une application de gestion et d'assistance à l'élevage, sous forme de PWA installable, pensée d'abord pour le téléphone.

**Utilisateur :** un éleveur, souvent debout dans son bâtiment, une seule main libre, parfois en plein soleil, avec un téléphone Android d'entrée de gamme et une connexion instable. Il n'est pas forcément à l'aise avec l'informatique.

**La V1 est réussie si l'éleveur peut :**
- savoir ce qu'il doit faire aujourd'hui en moins de 5 secondes après l'ouverture ;
- enregistrer une saillie en moins de 15 secondes ;
- tout faire sans internet, après la première ouverture.

## 2. Périmètre

**Inclus :**
- le lapin, de bout en bout, sur les 9 modules de la spécification ;
- un écran d'accueil de choix de l'espèce : Lapins actif, Porcs et Poules visibles avec la mention « Bientôt » ;
- le suivi de reproducteurs individuels **et** de lots (portées, engraissement) ;
- les entrées de stock d'aliment (achats), nécessaires au calcul du stock restant ;
- des conseils produits par des règles simples et lisibles, sans IA ;
- la sauvegarde et la restauration des données par fichier.

**Exclu de la V1 :** comptes utilisateurs, serveur, synchronisation, paiement, gestion financière, IA, autres langues que le français. N'ajoute rien de cette liste, mais ne prends aucune décision qui empêcherait de l'ajouter plus tard.

## 3. Technique

- React, TypeScript strict, Vite
- Tailwind CSS, avec les couleurs, rayons, ombres et durées définis comme variables de thème
- Dexie (IndexedDB) pour les données locales
- `vite-plugin-pwa` pour le manifeste, le service worker et le fonctionnement hors ligne
- Motion pour les animations, React Router pour la navigation
- React Hook Form et Zod pour les formulaires
- date-fns avec la locale française
- Lucide pour les icônes d'interface, police embarquée localement (aucun appel à un CDN)
- Vitest pour la logique métier, Playwright pour les parcours

Utilise les versions stables actuelles et vérifie leur documentation en cas de doute.

**Organisation :**
- `src/domain/` : règles métier en fonctions pures, sans React ni base de données
- `src/domain/species/` : un fichier de paramètres par espèce
- `src/data/` : schéma Dexie, migrations, accès aux données
- `src/features/` : un dossier par fonctionnalité
- `src/ui/` : composants partagés

**Données :**
- Chaque enregistrement a un UUID, `createdAt`, `updatedAt` et `deletedAt` (suppression logique), pour permettre une synchronisation future.
- Les dates d'élevage sont des dates locales sans heure (`AAAA-MM-JJ`), pour éviter les décalages de fuseau.
- Les échéances se recalculent à partir des événements. Seuls sont stockés leur état (fait, reporté, ignoré) et les tâches ajoutées à la main.
- Demande le stockage persistant avec `navigator.storage.persist()`.

## 4. Règles métier du lapin

Aucune de ces valeurs ne doit être écrite en dur dans un composant. Elles vivent dans `species/lapin.ts`, sont modifiables dans les Réglages, et sont affichées comme « valeurs indicatives, à valider par un vétérinaire ou un technicien ».

| Paramètre | Valeur par défaut |
|---|---|
| Palpation après saillie | 14 jours |
| Pose de la boîte à nid après saillie | 28 jours |
| Mise bas après saillie | 31 jours (fenêtre de 29 à 33) |
| Retrait de la boîte à nid après mise bas | 21 jours |
| Nouvelle saillie après mise bas | 11 jours |
| Sevrage après mise bas | 35 jours |
| Âge à la première saillie | femelle 5 mois, mâle 6 mois |
| Aliment, femelle au repos ou mâle | 130 g par jour |
| Aliment, femelle gestante | 170 g par jour |
| Aliment, femelle allaitante | 350 g par jour |
| Aliment, lapin en engraissement | 110 g par jour |
| Surface par reproducteur | 0,5 m² |
| Densité en engraissement | 14 lapins par m² |

**À respecter :**
- La lapine n'a pas de cycle de chaleurs régulier : son ovulation est provoquée par la saillie. Affiche donc « Prochaine saillie conseillée », pas « Prochaine chaleur ».
- Une palpation négative annule les échéances de gestation et propose une nouvelle saillie.
- Une mise bas enregistrée remplace la date prévue par la date réelle dans tous les calculs suivants.
- À la mise bas, saisir nés vivants et mort-nés crée la portée. Au sevrage, saisir le nombre de sevrés permet de créer un lot d'engraissement.
- Avertir, sans bloquer, si la femelle est trop jeune, si elle est déjà gestante ou si les deux reproducteurs sont apparentés (même père ou même mère).
- Ne propose ni dose ni calendrier vaccinal inventés : l'éleveur saisit ceux de son vétérinaire. Pour chaque traitement, prévois un délai d'attente avant consommation, avec alerte tant qu'il court.

**Indicateurs :** taux de mortalité, nés vivants par portée, sevrés par portée, taux de réussite des saillies, croissance moyenne par jour, stock d'aliment en jours restants. Si les données manquent, dis-le au lieu d'afficher 0.

**Conseils :** chaque conseil indique le fait observé et l'action proposée. Exemple : « Il reste 4 jours d'aliment. Pensez à en racheter. »

## 5. Navigation et écrans

Barre de navigation en bas, à 5 entrées : **Accueil**, **Animaux**, bouton central **+**, **Agenda**, **Plus**.

- **Accueil (tableau de bord) :** les tâches du jour et en retard d'abord, puis le résumé, l'alimentation, la densité et les performances. Une tâche se valide directement depuis la liste.
- **Bouton + :** panneau glissant avec saillie, mise bas, animal, traitement, pesée, mortalité, achat d'aliment, tâche.
- **Animaux :** recherche, filtres, liste. La fiche montre le statut actuel, la prochaine échéance, puis l'historique en frise.
- **Agenda :** vue semaine et vue mois, avec un code visuel par type de tâche.
- **Plus :** alimentation, santé, hygiène, logement, produits, statistiques, réglages, sauvegarde.

**Premier lancement :** 3 écrans au maximum, puis choix entre créer son élevage et explorer avec des données d'exemple. Celles-ci sont clairement signalées et effaçables en un geste.

## 6. Ergonomie

- Conçois à 360 px de large, puis adapte à la tablette et à l'ordinateur.
- Zones tactiles d'au moins 48 px, actions principales dans la zone du pouce.
- Une seule décision principale par écran. Valeurs préremplies partout où c'est possible, date du jour par défaut.
- Clavier numérique pour les nombres, boutons + et − pour les petites quantités.
- Après une action : confirmation brève avec « Annuler ». Une fenêtre de confirmation seulement pour ce qui est irréversible.
- Un brouillon de formulaire n'est jamais perdu.
- Mots simples, pas de jargon informatique. Les boutons disent ce qu'ils font : « Enregistrer la saillie », pas « Valider ».
- Chaque écran vide explique quoi faire et propose le bouton correspondant.
- Les erreurs disent ce qui ne va pas et comment le corriger.
- Contraste WCAG AA, statut jamais indiqué par la couleur seule, focus visible.

## 7. Identité visuelle

**Nom provisoire :** « Élevia », défini à un seul endroit pour pouvoir le changer.

**Direction :** un outil professionnel, chaleureux et calme, ancré dans le travail de la terre. Ce doit être une application qu'on respecte, pas un jouet ni un tableau de bord d'entreprise générique.

- Couleur de marque : vert profond. Accent : ocre doré, réservé à l'action principale et aux échéances. Neutres légèrement chauds. Le rouge est réservé aux urgences.
- Thèmes clair et sombre, chacun réellement travaillé.
- Une seule famille de police, très lisible, avec des chiffres tabulaires. Les nombres importants sont grands.
- La hiérarchie vient de la taille, de l'espace et du contraste. N'encadre pas tout dans des cartes.
- À éviter : dégradés violets ou bleus, effet verre, emojis en guise d'icônes, ombres lourdes, texte gris pâle.

**Logo :** en SVG, dessiné à la main dans le code.
- Un symbole simple et géométrique qui associe l'animal et la croissance, par exemple deux oreilles de lapin qui se lisent aussi comme deux feuilles.
- Il doit rester valable quand les porcs et les poules arriveront, et rester reconnaissable à 24 px et en une seule couleur.
- Propose 3 pistes sur une page de comparaison, à 24, 64 et 192 px, sur fond clair et sombre. Recommande-en une.
- Une fois la piste choisie : symbole, version avec le nom, icônes PWA de 192 et 512 px, icône maskable, icône Apple, favicon.

## 8. Animations

Une animation sert à comprendre ce qui vient de se passer. Elle ne fait jamais attendre.

- **Ouverture :** le logo se dessine en moins de 900 ms, au lancement à froid seulement, sans retarder l'affichage des données.
- **Navigation :** passage continu de la ligne d'une liste à la fiche de l'animal.
- **Panneau + :** il suit le doigt, avec un ressort, et se ferme en glissant.
- **Tâche terminée :** la coche se trace, la ligne se replie, le compteur s'ajuste. C'est le moment signature de l'application : soigne-le particulièrement.
- **Gestation :** un anneau de progression montre le jour actuel sur 31.
- **Appui :** léger enfoncement immédiat des boutons.

Durées de 120 à 300 ms. Anime uniquement `transform` et `opacity`, sauf nécessité. Respecte `prefers-reduced-motion`. Pas d'apparition en cascade à chaque visite d'un écran.

## 9. PWA et performance

- Installable, avec une invitation discrète après la première action utile, et des instructions propres à l'iPhone.
- Tous les écrans fonctionnent hors ligne. Une nouvelle version est proposée, jamais imposée pendant une saisie.
- Zones de sécurité gérées (encoche, barre de gestes), pas de zoom involontaire sur les champs.
- JavaScript initial sous 200 Ko compressé, écrans secondaires chargés à la demande.
- Lighthouse mobile : au moins 90 en performance et 95 en accessibilité, mesuré sur la version de production.
- Listes fluides avec 500 animaux.

**Rappels :** sans serveur, une PWA ne peut pas envoyer de façon fiable une notification quand elle est fermée. En V1, les alertes s'affichent donc dans l'application, avec un badge sur l'icône là où c'est pris en charge, et l'export d'une échéance vers le calendrier du téléphone (`.ics`). N'annonce jamais à l'utilisateur une notification qui ne partira pas.

## 10. Déroulement

Avance par étapes. À la fin de chacune, lance l'application, vérifie-la à 360 px avec des captures d'écran, corrige ce qui ne va pas, puis résume et **attends mon accord**.

1. **Fondations et identité :** projet, thème, 3 pistes de logo, écran d'accueil et tableau de bord avec des données d'exemple. C'est ici qu'on valide le style.
2. **Cœur métier :** données, animaux, cycle de reproduction, agenda, tâches. Avec les tests des calculs.
3. **Gestion quotidienne :** alimentation et stock, santé, produits, hygiène, logement.
4. **Pilotage :** performances, statistiques, conseils, sauvegarde et restauration.
5. **Finition :** hors ligne, installation, animations, accessibilité, performance.

**Tests indispensables :** toutes les échéances du cycle, passages de mois et d'année, années bissextiles, palpation négative, mise bas en avance ou en retard, stock restant, sauvegarde puis restauration sans perte. Un parcours Playwright complet : créer une femelle et un mâle, enregistrer une saillie, puis la mise bas, puis le sevrage, y compris hors ligne.

**Règles de travail :**
- Pas de bouton inactif ni de fausse fonctionnalité. Ce qui n'est pas prêt n'apparaît pas, sauf les deux espèces « Bientôt ».
- Si un choix change vraiment le produit, pose-moi la question. Sinon, choisis, puis signale-le.
- Dis clairement ce qui n'a pas été testé ou ne fonctionne pas.

Commence par l'étape 1.
