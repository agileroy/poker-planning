# Participant Presence Specification

## Purpose
Arrivée dans une salle, pseudo, liste des présents en temps réel, sortie volontaire et retrait automatique des inactifs. Couvre `site/js/ui.js`, `site/js/room-store.js` et les règles `participants` / `pseudos` de `database.rules.json`.

## Requirements

### Requirement: Rejoindre avec un téléphone
Sur un écran large (760 px et plus), la salle SHALL afficher en permanence une carte « Rejoindre avec un téléphone » avec un QR code de l'adresse courte de la salle ouverte et cette adresse en clair, sans gêner la liste des présents, les cartes ni les résultats. Un clic sur le QR code SHALL l'afficher en grand au centre de l'écran ; la touche Échap, un clic en dehors ou un bouton « Fermer » SHALL le refermer. Le QR code SHALL rester lisible en thème sombre (modules sombres sur fond clair). Sur un écran étroit, le QR code MUST NOT être affiché ; un bouton « Partager le lien » SHALL ouvrir le partage du téléphone avec l'adresse de la salle, ou à défaut copier cette adresse et le confirmer. Le générateur de QR code SHALL être embarqué dans le site, sans chargement depuis un service externe.

#### Scenario: Retardataire en réunion
- **GIVEN** l'animateur qui partage son écran d'ordinateur, salle « Produit » ouverte
- **WHEN** un retardataire scanne le QR code de la carte « Rejoindre avec un téléphone »
- **THEN** son téléphone ouvre la salle « Produit », et il peut choisir son pseudo

#### Scenario: QR code agrandi
- **GIVEN** la salle sur un ordinateur
- **WHEN** l'utilisateur clique sur le QR code, puis appuie sur Échap
- **THEN** le QR code s'affiche en grand au centre de l'écran, puis se referme

#### Scenario: Sur téléphone
- **GIVEN** la salle sur un téléphone de 390 px de large
- **WHEN** elle s'affiche
- **THEN** aucun QR code n'est visible, et les boutons « Copier le lien » et « Partager le lien » sont proposés

### Requirement: Choix du pseudo
À sa première arrivée, le participant SHALL choisir un pseudo avant d'entrer dans la salle. Le pseudo SHALL être débarrassé de ses espaces de début et de fin, et compter de 1 à 20 caractères. Un pseudo vide ou trop long MUST être refusé avec un message qui explique la règle.

#### Scenario: Première arrivée
- **GIVEN** un navigateur qui n'a jamais utilisé le site
- **WHEN** le participant ouvre l'adresse du site
- **THEN** l'écran de choix du pseudo s'affiche, et la salle n'est pas visible

#### Scenario: Pseudo vide
- **GIVEN** l'écran de choix du pseudo
- **WHEN** le participant valide «   » (uniquement des espaces)
- **THEN** il reste sur l'écran avec le message « Choisissez un pseudo de 1 à 20 caractères »

### Requirement: Pseudo unique dans la salle
Deux participants présents dans la même salle MUST NOT avoir le même pseudo ; le même pseudo SHALL rester possible dans deux salles différentes. La comparaison SHALL ignorer la casse et les espaces de début et de fin. Un pseudo déjà pris SHALL être refusé avec un message demandant d'en choisir un autre. Un pseudo SHALL redevenir disponible dès que son titulaire a quitté la salle.

#### Scenario: Pseudo déjà pris
- **GIVEN** « Julie » présente dans la salle « Produit »
- **WHEN** un autre participant choisit « julie » dans cette salle
- **THEN** il reste sur l'écran de choix avec le message « Ce pseudo est déjà utilisé, choisissez-en un autre »

#### Scenario: Même pseudo dans une autre salle
- **GIVEN** « Julie » présente dans la salle « Produit »
- **WHEN** une autre personne choisit « Julie » dans la salle « Tech »
- **THEN** elle entre dans la salle « Tech » sous ce pseudo

#### Scenario: Pseudo libéré
- **GIVEN** « Julie » qui a fermé son onglet
- **WHEN** un autre participant choisit « Julie » dans la même salle
- **THEN** il entre dans la salle sous ce pseudo

### Requirement: Pseudo mémorisé
Le pseudo choisi SHALL être mémorisé dans le navigateur, pour toutes les salles. Aux visites suivantes, dans n'importe quelle salle, le participant SHALL entrer directement avec ce pseudo, sans le ressaisir. Si le pseudo mémorisé est pris par un autre participant présent dans la salle, l'écran de choix SHALL s'afficher, prérempli, avec le message de pseudo déjà utilisé. L'écran de choix SHALL rappeler le nom de la salle. Depuis la salle, le participant SHALL pouvoir changer de pseudo, selon les mêmes règles.

#### Scenario: Retour d'un participant
- **GIVEN** un participant qui a choisi « Marc » la semaine précédente dans ce navigateur, dans la salle « Produit »
- **WHEN** il ouvre la salle « Tech »
- **THEN** il arrive directement dans la salle « Tech » sous le pseudo « Marc »

#### Scenario: Changement de pseudo
- **GIVEN** « Marc » dans la salle
- **WHEN** il choisit « Changer de pseudo » et saisit « Marco »
- **THEN** les autres participants voient « Marco » à la place de « Marc », et « Marco » est mémorisé

### Requirement: Liste des présents en temps réel
La salle SHALL afficher la liste des participants, triée par ordre alphabétique, avec le participant courant signalé (« vous »). La liste SHALL se mettre à jour en temps réel quand un participant arrive, change de pseudo, quitte la salle ou en est retiré. Un participant dont la connexion est coupée (téléphone en veille, ordinateur verrouillé, réseau perdu) MUST NOT disparaître de la liste : il SHALL y rester, marqué « hors ligne », jusqu'à son retour, son départ, ou son retrait.

#### Scenario: Arrivée d'un participant
- **GIVEN** Julie et Marc dans la salle
- **WHEN** Léa entre dans la salle
- **THEN** Léa apparaît dans la liste de Julie et de Marc en quelques secondes

#### Scenario: Départ d'un participant
- **GIVEN** Julie, Marc et Léa dans la salle
- **WHEN** Léa clique sur « Quitter »
- **THEN** Léa disparaît de la liste de Julie et de Marc

#### Scenario: Téléphone en veille
- **GIVEN** Julie et Marc dans la salle, Marc a voté
- **WHEN** le téléphone de Marc se met en veille
- **THEN** Marc reste dans la liste de Julie, marqué « hors ligne », et son vote compte

#### Scenario: Retour de veille
- **GIVEN** Marc « hors ligne » depuis 5 minutes
- **WHEN** Marc déverrouille son téléphone
- **THEN** Marc n'est plus marqué « hors ligne », sans action de sa part

### Requirement: Quitter la salle
La salle SHALL proposer un bouton « Quitter ». Il SHALL retirer immédiatement le participant de la liste des présents de tous les participants, retirer son vote si les cartes ne sont pas révélées, et libérer son pseudo. Il SHALL ensuite demander au navigateur de fermer l'onglet. Les navigateurs n'autorisant cette fermeture que dans certains cas (onglet ouvert par un script, ou onglet sans autre page dans son historique), l'onglet SHALL, s'il reste ouvert, afficher « Vous avez quitté la salle » avec un bouton « Revenir dans la salle » et un lien « Toutes les salles ». Le pseudo SHALL rester mémorisé dans le navigateur pour le retour.

#### Scenario: Quitter la salle
- **GIVEN** Julie et Marc dans la salle, Marc ayant voté 5, cartes non révélées
- **WHEN** Marc clique sur « Quitter »
- **THEN** Marc disparaît aussitôt de la liste de Julie, son vote n'est plus compté, et chez Marc l'onglet se ferme ou affiche « Vous avez quitté la salle »

#### Scenario: Retour après avoir quitté
- **GIVEN** l'écran « Vous avez quitté la salle » chez Marc
- **WHEN** il clique sur « Revenir dans la salle »
- **THEN** il revient dans la même salle sous le pseudo « Marc », sans le ressaisir

### Requirement: Activité des participants
L'heure de la dernière activité d'un participant SHALL être mesurée par l'horloge du serveur temps réel. Comptent comme activité : l'arrivée dans la salle, le vote, le retrait de vote, « Révéler », « Nouveau vote », le changement de pseudo, et toute interaction avec la page (souris, clavier, écran tactile) pendant que l'onglet est affiché à l'écran. L'activité due aux seules interactions SHALL être enregistrée au plus une fois toutes les 5 minutes. Un participant sans activité depuis plus de 20 minutes SHALL être considéré comme inactif.

#### Scenario: Participant qui suit une longue discussion
- **GIVEN** Marc, qui n'a ni voté ni cliqué depuis 25 minutes mais a bougé la souris sur l'onglet affiché il y a 3 minutes
- **WHEN** l'inactivité est évaluée
- **THEN** Marc est actif

#### Scenario: Onglet oublié en arrière-plan
- **GIVEN** Paul, dont l'onglet est resté en arrière-plan sans aucune action depuis 2 heures
- **WHEN** l'inactivité est évaluée
- **THEN** Paul est inactif

### Requirement: Retrait automatique des inactifs
Les participants inactifs SHALL être retirés automatiquement de la salle, sans action de personne : chaque navigateur présent dans la salle SHALL vérifier au moins une fois par minute s'il y a des participants inactifs et les retirer. Un retiré disparaît de la liste, son vote n'est plus compté et son pseudo est libéré. Un participant MUST NOT se retirer lui-même ni retirer un participant actif. Les règles de sécurité du service temps réel MUST n'autoriser à retirer un autre participant que s'il est inactif depuis plus de 20 minutes selon l'horloge du serveur. Un participant retiré dont l'onglet est encore ouvert SHALL voir « Vous avez été retiré de la salle pour inactivité » avec le bouton « Revenir dans la salle ».

#### Scenario: Retrait automatique
- **GIVEN** Julie et Marc actifs dans la salle, et Paul inactif depuis 2 heures
- **WHEN** une minute s'écoule
- **THEN** Paul a disparu de la liste de Julie et de Marc, sans que personne n'ait cliqué

#### Scenario: Retour d'un participant retiré
- **GIVEN** Paul retiré pour inactivité, son onglet toujours ouvert
- **WHEN** il revient sur son onglet
- **THEN** il voit « Vous avez été retiré de la salle pour inactivité » et peut revenir dans la salle sous son pseudo, sans le ressaisir

### Requirement: Rechargement et onglets multiples
Recharger la page MUST NOT faire perdre au participant son pseudo ni son vote du tour en cours. Plusieurs onglets ouverts dans le même navigateur SHALL représenter un seul participant, présent tant qu'au moins un onglet est ouvert.

#### Scenario: Rechargement pendant un vote
- **GIVEN** Marc qui a voté 5, cartes non révélées
- **WHEN** il recharge la page
- **THEN** il revient dans la salle sous le pseudo « Marc » avec sa carte 5 sélectionnée, et les autres le voient toujours comme ayant voté

### Requirement: Revenir à la liste des salles
Une salle SHALL afficher son nom et un lien « Toutes les salles ». Revenir à la liste, par ce lien ou par le bouton Précédent du navigateur, SHALL quitter la salle comme le bouton « Quitter » (présence, vote non révélé et pseudo libérés), sans écran intermédiaire. Ouvrir une autre salle SHALL de même quitter la précédente : un navigateur MUST NOT être présent dans deux salles à la fois depuis le même onglet.

#### Scenario: Retour à la liste
- **GIVEN** Julie et Marc dans la salle « Produit »
- **WHEN** Marc clique sur « Toutes les salles »
- **THEN** Marc voit la liste des salles, et il disparaît de la liste des présents de Julie

### Requirement: Copier le lien depuis la salle
Dans la carte « Rejoindre avec un téléphone », une icône de copie SHALL suivre l'adresse de la salle. Un clic SHALL copier l'adresse courte dans le presse-papiers, changer l'icône en coche et afficher « Lien copié » pendant quelques secondes. Si le navigateur refuse la copie, l'adresse SHALL être affichée dans un message pour une copie manuelle. L'en-tête de la salle MUST NOT répéter l'adresse ni proposer de bouton de copie.

#### Scenario: Copier le lien en réunion
- **GIVEN** l'animateur sur ordinateur dans la salle « Produit », de code `kfqz`
- **WHEN** il clique sur l'icône de copie à côté de l'adresse, dans la carte du QR code
- **THEN** le presse-papiers contient `https://agileroy.github.io/poker-planning/#kfqz`, l'icône devient une coche et « Lien copié » s'affiche

### Requirement: Retirer un participant
Le panneau « Présents » SHALL proposer « Gérer », qui affiche un bouton de retrait à côté de chaque autre participant (votants et observateurs). Le retrait SHALL demander confirmation, retirer le participant de la salle et libérer son pseudo. Le participant retiré SHALL voir « Un participant vous a retiré de la salle » avec « Revenir dans la salle ». Les règles de la base SHALL n'accepter ce retrait que d'un participant de la salle (ou d'un inactif, comme avant).

#### Scenario: Doublon après changement d'appareil
- **GIVEN** « Paul » hors ligne sur son ordinateur
- **WHEN** Julie clique sur « Gérer », puis retire Paul et confirme
- **THEN** Paul disparaît de la liste, et le pseudo « Paul » est de nouveau libre

### Requirement: Pseudo d'une connexion fantôme
Une connexion sans pseudo MUST NOT réserver un pseudo. Un participant retiré SHALL effacer ses connexions ; les fiches sans pseudo inactives depuis plus de 20 minutes SHALL être nettoyées. Prendre le pseudo d'un participant hors ligne SHALL retirer sa fiche, pour ne pas afficher deux fois le même pseudo.

#### Scenario: Pseudo bloqué par un fantôme
- **GIVEN** Marc retiré pour inactivité, dont le téléphone s'est reconnecté sans pseudo
- **WHEN** Marc entre « Marc » depuis un autre appareil
- **THEN** il entre dans la salle
