## ADDED Requirements

### Requirement: Choix du jeu de cartes
Une salle SHALL proposer deux jeux, au choix de n'importe quel participant pour toute la salle : « Points » (?, 0, 1, 2, 3, 5, 8, ciseaux, par défaut) et « T-shirt » (?, XS, S, M, L, XL, ciseaux). Changer de jeu SHALL relancer le tour comme « Nouveau vote », après confirmation si des votes existent ou si les cartes sont révélées.

#### Scenario: Passer en tailles de t-shirt
- **GIVEN** une salle en « Points », Julie a voté 5
- **WHEN** Marc choisit « T-shirt » et confirme
- **THEN** tout le monde voit les cartes XS à XL, et le vote de Julie est effacé

### Requirement: Lien du ticket estimé
Sous le nom de la salle, n'importe quel participant SHALL pouvoir ajouter, changer ou retirer le lien du ticket estimé, visible de toute la salle et cliquable (nouvel onglet). Seules les adresses http(s) SHALL être acceptées (« https:// » ajouté si absent). Le lien SHALL afficher la clé du ticket quand l'adresse en contient une (« PROJ-123 »). « Nouveau vote » MUST NOT effacer le lien.

#### Scenario: Ajouter le lien
- **GIVEN** Julie et Marc dans la salle
- **WHEN** Julie colle « https://acme.atlassian.net/browse/PROJ-123 »
- **THEN** Marc voit « PROJ-123 », qui ouvre le ticket dans un nouvel onglet

## MODIFIED Requirements

### Requirement: Participants attendus
Tant que les cartes ne sont pas révélées, quand au moins 4 participants présents votent (hors observateurs), qu'au moins 75 % d'entre eux ont voté et que tous n'ont pas encore voté, la salle SHALL afficher sous la liste des présents, au-dessus de « Révéler », la ligne « En attente de » suivie des pseudos des votants sans vote, triés par ordre alphabétique (« En attente de Paul », « En attente de Léa et Paul »). La ligne MUST NOT s'afficher avec moins de 4 votants, sous 75 % de votes, quand tout le monde a voté, ni après la révélation. Les observateurs MUST NOT être attendus. Les votants attendus SHALL être les votants connectés et les votants hors ligne qui ont déjà voté : un votant hors ligne sans vote MUST NOT empêcher la révélation automatique ni apparaître dans « En attente de ».

#### Scenario: Un retardataire sur cinq
- **GIVEN** cinq votants présents dont quatre ont voté, Paul non
- **WHEN** la salle s'affiche
- **THEN** la ligne « En attente de Paul » apparaît au-dessus de « Révéler »

#### Scenario: Seuil de 75 %
- **GIVEN** quatre votants présents dont trois ont voté (75 %), Paul non
- **WHEN** la salle s'affiche
- **THEN** la ligne « En attente de Paul » apparaît

#### Scenario: Sous le seuil
- **GIVEN** cinq votants présents dont trois ont voté (60 %)
- **WHEN** la salle s'affiche
- **THEN** aucune ligne d'attente n'apparaît

#### Scenario: Trop peu de votants
- **GIVEN** trois votants présents dont deux ont voté, et une observatrice
- **WHEN** la salle s'affiche
- **THEN** aucune ligne d'attente n'apparaît

#### Scenario: Votant en veille sans vote
- **GIVEN** révélation automatique, Julie et Marc ont voté, Léa est hors ligne sans vote
- **WHEN** le dernier vote arrive
- **THEN** le décompte de révélation démarre
