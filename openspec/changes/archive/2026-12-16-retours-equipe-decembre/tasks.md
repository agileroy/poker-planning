## 1. Base

- [x] 1.1 `database.rules.json` : `settings/deck`, `story`, valeurs XS à XL, retrait d'un participant par un participant, réservations orphelines. Vérification : `tests/rules.test.mjs`.

## 2. Logique et données

- [x] 2.1 `poker-core.js` : jeux de cartes, résultats par rang, participants `away`, votants attendus, fiches sans pseudo, retrait, lien du ticket. Vérification : `npm test`.
- [x] 2.2 `room-store.js` : `setDeck`, `setStory`, `removeParticipant`, reprise du pseudo d'un absent, `stopPresence` qui efface ses connexions.

## 3. Interface

- [x] 3.1 Choix « Points / T-shirt », « Gérer » et retrait, « hors ligne », lien du ticket, message de retrait. Vérification : aperçu local avec un store factice, ordinateur et téléphone.

## 4. Publication

- [x] 4.1 Mettre à jour `README.md`.
- [x] 4.2 Merger sur `main`, puis vérifier le job `rules` et le site. Fait le 16 décembre 2026 (merge 5daefb6, PR #14) : règles « released successfully », site publié.
