# Vote Results Specification

## Purpose
Résultats affichés après la révélation : histogramme de répartition, médiane, consensus et alerte ciseaux. Couvre `computeResults` dans `site/js/poker-core.js`.

## Requirements

### Requirement: Résultats affichés après la révélation
Après la révélation, la salle SHALL afficher les résultats des votes des participants présents. Avant la révélation, les résultats MUST NOT être affichés. Les résultats SHALL comprendre la répartition des votes, la médiane, et selon le cas le message de consensus et l'alerte ciseaux.

#### Scenario: Pas de résultats avant la révélation
- **GIVEN** des votes en cours, cartes non révélées
- **WHEN** la salle s'affiche
- **THEN** aucune répartition, médiane ni message de consensus n'est visible

#### Scenario: Récapitulatif amené à l'écran à la révélation
- **GIVEN** un participant dont l'écran ne montre pas entièrement les résultats (par exemple resté sur ses cartes, en bas de la page)
- **WHEN** les votes sont révélés, par lui ou par un autre participant
- **THEN** la page défile jusqu'aux résultats (sans animation si l'utilisateur a demandé de réduire les animations), et ne bouge pas si les résultats sont déjà entièrement visibles ou à l'ouverture d'une salle déjà révélée

### Requirement: Répartition des votes
La répartition SHALL s'afficher sous forme d'histogramme, sans pseudos : une colonne par cran de l'échelle 0, 1, 2, 3, 5, 8, du plus petit au plus grand vote chiffré joué, bornes comprises. Les crans non joués entre ces bornes SHALL apparaître avec 0 vote (trait plat) ; les crans en dehors MUST NOT apparaître. Les cartes `?` et ciseaux, si elles ont été jouées, SHALL suivre l'échelle, séparées d'elle, et ne pas apparaître sinon. Chaque colonne SHALL indiquer son nombre de votes ; sa hauteur est proportionnelle à ce nombre, et la ou les cartes les plus jouées SHALL ressortir en couleur pleine. Quand l'histogramme compte au moins deux crans chiffrés, un repère « médiane » SHALL se placer sur la colonne de la médiane, ou à mi-chemin entre les deux colonnes du milieu quand elle tombe entre deux cartes. Chaque colonne SHALL avoir un libellé accessible (« 2 : 4 votes »).

#### Scenario: Plage des votes
- **GIVEN** des votes révélés 2, 2, 2, 2, 3, 3
- **WHEN** les résultats s'affichent
- **THEN** l'histogramme a deux colonnes, 2 (4 votes, mise en avant) et 3 (2 votes), avec le repère de médiane sur 2

#### Scenario: Crans non joués
- **GIVEN** des votes révélés 2, 3, 3, 3, 8, 8
- **WHEN** les résultats s'affichent
- **THEN** l'histogramme a les colonnes 2 (1), 3 (3), 5 (0) et 8 (2), sans colonnes 0 ni 1

#### Scenario: Cartes hors échelle
- **GIVEN** des votes révélés 1, 3, ?, ciseaux
- **WHEN** les résultats s'affichent
- **THEN** l'histogramme a les colonnes 1 (1), 2 (0), 3 (1), puis, séparées, ? (1) et ciseaux (1)

#### Scenario: Consensus
- **GIVEN** des votes révélés 5, 5, 5
- **WHEN** les résultats s'affichent
- **THEN** l'histogramme a une seule colonne, 5 (3 votes), sans repère de médiane

### Requirement: Médiane des cartes chiffrées
Les résultats SHALL afficher, sous le libellé « Médiane », la médiane des seules cartes chiffrées ; les cartes `?` et ciseaux MUST être exclues. Avec un nombre impair de cartes chiffrées, ou quand les deux cartes du milieu sont identiques, la médiane SHALL s'afficher comme cette carte (« 3 »). Quand le nombre est pair et que les deux cartes du milieu diffèrent, les deux SHALL s'afficher, de la plus petite à la plus grande (« 2 – 3 »), sans valeur intermédiaire. S'il n'y a aucune carte chiffrée, la médiane SHALL s'afficher « – ». Les résultats MUST NOT afficher de moyenne.

#### Scenario: Médiane avec cartes non chiffrées
- **GIVEN** des votes révélés 3, 5, 8, ?, ciseaux
- **WHEN** les résultats s'affichent
- **THEN** la médiane affichée est « 5 »

#### Scenario: Vote isolé
- **GIVEN** des votes révélés 2, 2, 2, 2, 8
- **WHEN** les résultats s'affichent
- **THEN** la médiane affichée est « 2 »

#### Scenario: Nombre pair, cartes du milieu identiques
- **GIVEN** des votes révélés 2, 2, 2, 2, 3, 3
- **WHEN** les résultats s'affichent
- **THEN** la médiane affichée est « 2 »

#### Scenario: Nombre pair, cartes du milieu différentes
- **GIVEN** des votes révélés 2, 2, 3, 3
- **WHEN** les résultats s'affichent
- **THEN** la médiane affichée est « 2 – 3 »

#### Scenario: Aucune carte chiffrée
- **GIVEN** des votes révélés ?, ciseaux
- **WHEN** les résultats s'affichent
- **THEN** la médiane affichée est « – »

### Requirement: Consensus
Un message de consensus SHALL s'afficher quand au moins deux participants ont voté et que tous les votes portent sur la même carte chiffrée. Il MUST NOT s'afficher pour un seul votant, ni quand la carte commune est `?` ou ciseaux.

#### Scenario: Consensus
- **GIVEN** des votes révélés 3, 3, 3
- **WHEN** les résultats s'affichent
- **THEN** le message « Consensus : 3 » s'affiche

#### Scenario: Pas de consensus
- **GIVEN** des votes révélés 3, 3, 5
- **WHEN** les résultats s'affichent
- **THEN** aucun message de consensus ne s'affiche

### Requirement: Alerte ciseaux
Si au moins une carte ciseaux a été jouée, les résultats SHALL afficher l'alerte « Story à découper ? » avec le nombre de cartes ciseaux jouées.

#### Scenario: Carte ciseaux jouée
- **GIVEN** des votes révélés 5, 8, ciseaux
- **WHEN** les résultats s'affichent
- **THEN** l'alerte « Story à découper ? » s'affiche avec 1 carte ciseaux

### Requirement: Votes extrêmes
Après la révélation, le vote chiffré le plus bas et le vote chiffré le plus haut SHALL être déterminés, chacun avec les pseudos des participants présents qui l'ont joué, triés par ordre alphabétique ; ils servent à la mise en évidence des cartes et à l'encadré « Écart important ». Les résultats MUST NOT lister ces pseudos (« Plus bas » / « Plus haut »). Les cartes `?` et ciseaux MUST être ignorées. Les votes extrêmes MUST NOT être affichés quand il y a moins de deux valeurs chiffrées différentes. Dans la liste des présents, la carte révélée d'un participant qui a joué une valeur extrême SHALL être mise en évidence, avec un libellé accessible (« vote le plus bas » ou « vote le plus haut »).

#### Scenario: Extrêmes affichés
- **GIVEN** des votes révélés : Julie 1, Marc 8, Léa 8, Paul 3
- **WHEN** les résultats s'affichent
- **THEN** le plus bas est 1 (Julie), le plus haut 8 (Léa, Marc), et les cartes de Julie, Léa et Marc sont mises en évidence dans la liste des présents, sans liste de pseudos dans les résultats

#### Scenario: Cartes non chiffrées ignorées
- **GIVEN** des votes révélés : Julie ?, Marc 2, Léa 5, Paul ciseaux
- **WHEN** les résultats s'affichent
- **THEN** le plus bas est 2 (Marc) et le plus haut 5 (Léa)

#### Scenario: Pas d'extrêmes sans écart
- **GIVEN** des votes révélés : Julie 3, Marc 3, Léa ?
- **WHEN** les résultats s'affichent
- **THEN** aucune carte n'est mise en évidence comme extrême

### Requirement: Confettis en cas de consensus
Quand les cartes sont révélées et que les résultats affichent un consensus, chaque participant présent dans la salle à ce moment SHALL voir une pluie de confettis d'au plus 3 secondes, aux couleurs du thème. Les confettis MUST NOT empêcher de cliquer sur la page, MUST NOT être annoncés par les lecteurs d'écran, et MUST NOT apparaître à l'arrivée dans une salle déjà révélée, en l'absence de consensus, ni quand le système demande de réduire les animations (`prefers-reduced-motion`).

#### Scenario: Consensus célébré
- **GIVEN** Julie et Marc ayant voté 3
- **WHEN** les cartes sont révélées
- **THEN** des confettis tombent chez Julie et chez Marc, puis disparaissent en moins de 3 secondes

#### Scenario: Pas de consensus
- **GIVEN** Julie ayant voté 3 et Marc 5
- **WHEN** les cartes sont révélées
- **THEN** aucun confetti n'apparaît

#### Scenario: Animations réduites
- **GIVEN** Marc dont le système demande de réduire les animations
- **WHEN** les cartes sont révélées sur un consensus
- **THEN** Marc voit le message de consensus, sans confettis

### Requirement: Questions (carte ?)
Après la révélation, si au moins un participant présent a joué la carte `?`, les résultats SHALL afficher un message qui nomme ces participants, triés par ordre alphabétique, avec pour titre « Julie a joué « ? » » (une personne) ou « Julie et Paul ont joué « ? » » (plusieurs), puis le texte « Prenez le temps de clarifier la story avec elle ou lui. » (une personne) ou « Prenez le temps de clarifier la story avec eux. » (plusieurs). Le message MUST NOT s'afficher avant la révélation ni quand personne n'a joué `?`.

#### Scenario: Une question
- **GIVEN** des votes révélés : Julie ?, Marc 3, Paul 5
- **WHEN** les résultats s'affichent
- **THEN** le message a pour titre « Julie a joué « ? » » et pour texte « Prenez le temps de clarifier la story avec elle ou lui. »

#### Scenario: Plusieurs questions
- **GIVEN** des votes révélés : Paul ?, Julie ?, Marc 3
- **WHEN** les résultats s'affichent
- **THEN** le message a pour titre « Julie et Paul ont joué « ? » » et pour texte « Prenez le temps de clarifier la story avec eux. »

#### Scenario: Aucune question
- **GIVEN** des votes révélés : Julie 3, Marc 5
- **WHEN** les résultats s'affichent
- **THEN** aucun message de question ne s'affiche

### Requirement: Écart important
L'écart entre deux cartes chiffrées SHALL se mesurer en crans sur l'échelle 0, 1, 2, 3, 5, 8 (de 1 à 3 : 2 crans ; de 3 à 5 : 1 cran ; de 1 à 8 : 4 crans). Après la révélation, quand le vote chiffré le plus bas et le plus haut (voir « Votes extrêmes ») ont au moins 2 crans d'écart, les résultats SHALL afficher un encadré dont le titre nomme les deux camps avec leur vote, sous la forme « Julie (1) et Marc (8) ne voient pas la story de la même façon », sans afficher le nombre de crans. L'encadré SHALL ensuite poser deux questions, chacune sur sa propre ligne quelle que soit la largeur de l'écran : aux participants du vote le plus bas, « qu'est-ce qui te paraît plus simple ? », puis à ceux du vote le plus haut, « qu'est-ce qui te paraît plus compliqué ? ». Le tutoiement s'accorde au nombre de personnes (« te » pour une personne, « vous » pour plusieurs). L'encadré MUST NOT s'afficher pour un écart d'un cran, sans votes extrêmes, ni avant la révélation.

#### Scenario: Deux crans d'écart
- **GIVEN** des votes révélés : Julie 1, Marc 3
- **WHEN** les résultats s'affichent
- **THEN** l'encadré a pour titre « Julie (1) et Marc (3) ne voient pas la story de la même façon », puis les lignes « Julie, qu'est-ce qui te paraît plus simple ? » et « Marc, qu'est-ce qui te paraît plus compliqué ? »

#### Scenario: Plusieurs personnes dans un camp
- **GIVEN** des votes révélés : Julie 1, Paul 1, Léa 2, Marc 8
- **WHEN** les résultats s'affichent
- **THEN** l'encadré a pour titre « Julie et Paul (1) et Marc (8) ne voient pas la story de la même façon », puis les lignes « Julie et Paul, qu'est-ce qui vous paraît plus simple ? » et « Marc, qu'est-ce qui te paraît plus compliqué ? »

#### Scenario: Un seul cran
- **GIVEN** des votes révélés : Julie 3, Marc 5
- **WHEN** les résultats s'affichent
- **THEN** aucun encadré d'écart ne s'affiche

### Requirement: Présentation des messages à discuter
Les messages « Écart important », « Questions (carte ?) » et « Alerte ciseaux » SHALL partager une même présentation : encadré teinté avec une bordure de sa couleur, pastille ronde pleine contenant une icône blanche, titre en gras puis texte. Chaque message SHALL avoir sa couleur, distincte du vert du consensus : orange avec une icône de bulles de discussion pour l'écart important, rouge avec une icône de point d'interrogation pour la carte `?`, violet avec une icône de ciseaux pour la carte ciseaux. Les couleurs SHALL rester lisibles en thème clair et en thème sombre ; les icônes sont décoratives (masquées aux lecteurs d'écran), le texte porte le sens.

#### Scenario: Messages distincts
- **GIVEN** des votes révélés : Julie 1, Marc 3, Paul ?, Léa ciseaux
- **WHEN** les résultats s'affichent
- **THEN** l'écart s'affiche en orange avec les bulles, la question en rouge avec le point d'interrogation, et l'alerte ciseaux en violet avec les ciseaux

### Requirement: Résultats en tailles de t-shirt
En jeu « T-shirt », médiane, histogramme, votes extrêmes, écart important et consensus SHALL utiliser l'ordre XS < S < M < L < XL comme l'échelle des story points.

#### Scenario: Médiane en tailles
- **GIVEN** des votes S, M, M, XL
- **WHEN** les cartes sont révélées
- **THEN** la médiane affichée est « M », et l'histogramme montre S, M, L (0), XL
