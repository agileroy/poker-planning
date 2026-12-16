## MODIFIED Requirements

### Requirement: Liste des présents en temps réel
La salle SHALL afficher la liste des participants, triée par ordre alphabétique, avec le participant courant signalé (« vous »). La liste SHALL se mettre à jour en temps réel quand un participant arrive, change de pseudo, quitte la salle ou en est retiré. Un participant dont la connexion est coupée (téléphone en veille, ordinateur verrouillé, réseau perdu) MUST NOT disparaître de la liste : il SHALL y rester, marqué « hors ligne », jusqu'à son retour, son départ, ou son retrait.

#### Scenario: Téléphone en veille
- **GIVEN** Julie et Marc dans la salle, Marc a voté
- **WHEN** le téléphone de Marc se met en veille
- **THEN** Marc reste dans la liste de Julie, marqué « hors ligne », et son vote compte

#### Scenario: Retour de veille
- **GIVEN** Marc « hors ligne » depuis 5 minutes
- **WHEN** Marc déverrouille son téléphone
- **THEN** Marc n'est plus marqué « hors ligne », sans action de sa part

## ADDED Requirements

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
