## Why

Retours de l'équipe après plusieurs séances :

- certaines équipes estiment en **tailles de t-shirt** (XS à XL) plutôt qu'en story points ;
- un participant dont le téléphone se met en veille ou dont l'ordinateur se verrouille **disparaît aussitôt** de la liste et du vote, alors qu'il revient quelques minutes plus tard ;
- une personne n'a pas pu entrer : « pseudo déjà utilisé », alors que personne de ce nom n'était dans la salle. Cause : un participant retiré pour inactivité dont le téléphone se reconnecte recrée une connexion **sans pseudo**, que personne ne voit, mais qui garde la réservation du pseudo indéfiniment ;
- les participants veulent voir et ouvrir le **lien du ticket** estimé.

## What Changes

- **Jeu de cartes au choix pour la salle** : « Points » (?, 0, 1, 2, 3, 5, 8, ✂️) ou « T-shirt » (?, XS, S, M, L, XL, ✂️). Changer de jeu relance le tour (votes effacés, confirmation si des votes existent). Médiane, histogramme, écarts et consensus fonctionnent sur les tailles.
- **Participants en veille gardés** : un participant reste dans la salle tant qu'il ne l'a pas quittée ni n'en a été retiré ; sans connexion, il est affiché « hors ligne ». Son vote compte ; sans vote, il n'est pas attendu (révélation automatique, « En attente de »). Il revient automatiquement au réveil ; le retrait automatique après 20 minutes d'inactivité est inchangé.
- **Gérer les participants** : un bouton « Gérer » dans « Présents » permet à tout participant de retirer quelqu'un (confirmation) ; son pseudo est libéré. Le participant retiré voit « Un participant vous a retiré de la salle » et peut revenir.
- **Pseudos fantômes corrigés** : une fiche sans pseudo ne bloque plus un pseudo ; un participant retiré efface ses connexions ; les fiches sans pseudo sont nettoyées après 20 minutes. Reprendre le pseudo d'un participant hors ligne (même personne sur un autre appareil) retire l'ancienne fiche.
- **Lien du ticket estimé**, sous le nom de la salle : ajouté, changé ou retiré par n'importe quel participant, cliquable (nouvel onglet), adresses http(s) seulement ; la clé du ticket (« PROJ-123 ») est affichée quand l'adresse en contient une.

Hors périmètre : rôle d'organisateur (pas de compte : tout participant peut gérer, comme il peut déjà mettre la salle à la corbeille), historique des tickets.

## Capabilities

### Modified Capabilities

- `participant-presence` : participants hors ligne, retrait par un participant, pseudos fantômes.
- `voting-round` : choix du jeu de cartes, lien du ticket, votants attendus.
- `vote-results` : résultats sur l'échelle des tailles.
- `site-publication` : règles de la base.

## Impact

- `database.rules.json` : `settings/deck`, `story`, tailles dans les valeurs de vote, retrait d'un participant par un autre participant, libération des réservations de pseudo orphelines. Changements uniquement permissifs : les navigateurs restés sur l'ancienne version continuent de fonctionner.
- `site/js/poker-core.js`, `site/js/room-store.js`, `site/js/room-ui.js`, `site/js/widgets.js`, `site/index.html`, `site/app.css`.
- Tests : `tests/poker-core.test.mjs`, `tests/rules.test.mjs`, `tests/rooms.test.mjs`.
