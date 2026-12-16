# poker-planning

Poker planning des équipes, une salle par équipe, sans publicité.

**Site : https://agileroy.github.io/poker-planning/**

Cartes, au choix de la salle :

- **Points** : `?` · `0` · `1` · `2` · `3` · `5` · `8` · ✂️ (ciseaux : story à découper)
- **T-shirt** : `?` · `XS` · `S` · `M` · `L` · `XL` · ✂️

Changer de jeu relance le tour (votes effacés).

## Fonctionnement

- **Une salle par équipe**, sur le modèle des équipes de la [roue de la chance](https://agileroy.github.io/wheel-of-chance/) : l'adresse du site ouvre la liste des salles (avec le nombre de présents), où l'on crée la sienne. Chaque salle a un code de 4 lettres qui fait son adresse (`…/poker-planning/#kfqz`), ses présents et ses votes. Pas de compte. Les salles créées avant les codes courts gardent leur ancien lien (`#/room/<identifiant>`).
- Les noms de salle sont **uniques**, sans tenir compte des majuscules, des accents ni des espaces en trop. Une salle se **renomme** depuis la salle, sans changer d'adresse.
- Les salles supprimées passent par une **corbeille** : la salle se ferme et se vide pour ses présents ; on peut la restaurer (même lien, même QR code) ou la supprimer définitivement.
- **Copier le lien** en un clic, depuis la salle ou depuis la liste des salles. Sur ordinateur, un **QR code** de la salle permet aussi de la rejoindre depuis un téléphone (clic pour l'agrandir) ; sur téléphone, **Partager le lien**.
- Le pseudo est **unique** dans chaque salle et **mémorisé** dans le navigateur pour toutes les salles ; « Changer de pseudo » permet d'en changer.
- La liste des **présents** se met à jour en temps réel. Un participant dont le téléphone se met en veille ou dont l'ordinateur se verrouille **reste** dans la liste, marqué « hors ligne » : son vote compte, et sans vote il n'est pas attendu. Il revient tout seul au réveil.
- **Gérer** (panneau « Présents ») : n'importe quel participant peut retirer quelqu'un de la salle (doublon, personne partie) ; son pseudo est libéré et il peut revenir avec le lien.
- **Lien du ticket estimé**, sous le nom de la salle : ajouté par n'importe quel participant, cliquable pour tous (adresses http(s) seulement ; la clé du ticket, « PROJ-123 », est affichée quand l'adresse en contient une).
- Les votes des autres restent **cachés** (carte de dos) jusqu'à ce que quelqu'un clique sur **Révéler**. On peut changer ou retirer son vote jusque-là ; après, les votes sont figés.
- **Nouveau vote** efface tous les votes et recommence un tour, pour tout le monde.
- **Quitter**, ou revenir à la liste (« Toutes les salles », bouton Précédent), retire de la salle ; les participants inactifs depuis plus de 20 minutes (onglet oublié) sont retirés automatiquement.
- Après la révélation : histogramme des votes (du plus petit au plus grand, crans vides compris, repère de médiane), médiane (sans `?` ni ✂️ ; les deux cartes du milieu, « 2 – 3 », si elles diffèrent), consensus quand tout le monde a la même carte, alerte « Story à découper ? » si une carte ✂️ a été jouée.

## Réseau d'entreprise

Le VPN de l'entreprise (proxy Zscaler) bloque GitHub Pages et Firebase : rejoindre la salle depuis un téléphone, hors VPN.

## Tuto vidéo

Un tuto vidéo de 1 min 15, avec sous-titres, est intégré à l'accueil (`site/video/`) : créer la salle, voter, révéler, parler des écarts.

## Architecture

Site statique (HTML/CSS/JavaScript, sans build) publié sur GitHub Pages ; l'état partagé des salles est dans Firebase Realtime Database (connexion anonyme), sous `rooms/<code>`, les noms réservés sous `roomNames`.

- `site/js/poker-core.js` : logique métier pure (cartes, pseudo, vue de la salle, résultats, noms et écritures des salles), testée avec Node.js ;
- `site/js/room-store.js` : seul module qui parle à Firebase ;
- `site/js/ui.js` : routage (une page n'ouvre qu'une salle : en changer recharge la page, après l'avoir quittée) ; `site/js/lobby.js` : liste des salles et corbeille ; `site/js/room-ui.js` : la salle ; `site/js/widgets.js` : utilitaires d'interface ; `site/js/app.js` : point d'entrée ; `site/admin.html`, `site/js/admin-app.js` et `site/js/admin.js` : administration ;
- `site/js/firebase-config.js` : configuration web Firebase (publique par nature) ;
- `site/vendor/` : générateur de QR code `qrcode-generator` 1.4.4 (licence MIT) ;
- `database.rules.json` : règles de sécurité du projet Firebase `poker-planning-vleroy`, propre au poker planning (les autres outils ont chacun leur projet), limitées aux branches `rooms`, `roomNames` et `admins`. Elles sont publiées automatiquement à chaque push sur `main`, après les tests, par le job `rules` du workflow (Firebase CLI, compte de service du secret `FIREBASE_SERVICE_ACCOUNT`, projet désigné par `firebase.json` et `.firebaserc`).

## Développement

```sh
npm test                                          # tests de la logique métier et des règles (simulées)
python3 -m http.server 8765 --directory site      # puis http://localhost:8765
```

Chaque push sur `main` lance les tests, publie les règles de la base puis publie `site/` sur GitHub Pages ; un test en échec bloque les deux publications.

## Méthode

Le projet suit le développement piloté par les spécifications avec [OpenSpec](https://github.com/Fission-AI/OpenSpec) : `openspec/specs/` décrit le comportement attendu, `openspec/changes/` les changements en cours. Commandes Claude Code : `/opsx:explore`, `/opsx:propose`, `/opsx:apply`, `/opsx:archive`.

## Vos salles

L'accueil ne liste que les salles **créées, ouvertes ou retrouvées sur cet appareil** (mémorisées dans le navigateur, clé `poker-planning.my-rooms`) : les salles des autres équipes n'y apparaissent plus, la corbeille non plus. Une salle reste accessible par son lien ; « Retrouver une salle » l'ajoute à la liste à partir de son nom exact. « Retirer » l'enlève de la liste de cet appareil sans la supprimer.

Les règles de la base appliquent la même confidentialité : une salle ne se lit que par son identifiant (celui de son lien), et un nom réservé (`roomNames/$key`) que par sa clé exacte. Personne ne peut lister les salles des autres ni les télécharger toutes. L'accueil ne suit en temps réel que les salles de l'appareil ; l'unicité des noms se vérifie dans la réservation du nom.

Toute personne qui a le lien d'une salle peut la mettre à la corbeille puis la supprimer définitivement. Les codes de 4 lettres restent courts à taper, au prix d'un secret faible (environ 457 000 codes possibles) : une salle n'est pas listée, mais un code peut être deviné en essayant.

## Administration

`admin.html` (lien « Administration » en bas de l'accueil) liste toutes les salles, actives et à la corbeille, et permet de les mettre à la corbeille, les restaurer ou les supprimer définitivement. Elle demande une connexion Google, et seuls les comptes inscrits dans `admins` (valeur `true`) peuvent lister les salles : les règles le vérifient.

Mise en place, une seule fois :

1. Dans la console Firebase du projet `poker-planning-vleroy`, **Authentication → Sign-in method** : activer **Google**, et vérifier que `agileroy.github.io` figure dans les **domaines autorisés** (onglet Paramètres).
2. Ouvrir `admin.html` dans un navigateur qui autorise les fenêtres pop-up pour ce site, et se connecter avec Google : la page affiche l'identifiant du compte. La connexion passe obligatoirement par une fenêtre pop-up : une redirection perdrait son résultat, le site et le domaine de connexion de Firebase étant différents.
3. Dans **Realtime Database → Données**, à la racine, ajouter l'enfant `admins`, puis sous `admins` l'enfant `<identifiant>` avec la valeur `true`. Les règles n'autorisent aucune écriture dans `admins` depuis l'application.
4. Recharger `admin.html`.
