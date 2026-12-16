## Présence

`connections` (retirées par Firebase à la déconnexion) ne sert plus à afficher la liste : une fiche avec pseudo reste affichée, marquée `away` sans connexion. La disparition passe uniquement par « Quitter », le retrait automatique (20 min sans activité, inchangé) ou le retrait par un participant. Le retour d'onglet (`visibilitychange`) note l'activité. Le nombre de présents de l'accueil reste compté sur les connexions.

Votants attendus = votants connectés + absents qui ont voté : un téléphone en veille ne bloque pas la révélation automatique.

## Pseudos fantômes

Séquence observée : Marc est retiré pour inactivité pendant la veille ; au réveil, la reconnexion rouvre la présence avant que le retrait n'arrive, ce qui recrée `participants/marc/connections` sans pseudo ; `stopPresence` annulait seulement `onDisconnect`, donc cette connexion ne disparaissait jamais, et la réservation `pseudos/marc` restait « tenue par un présent ».

Corrections : un titulaire ne tient son pseudo que s'il est connecté **et** a un pseudo (interface et règles) ; `stopPresence` efface ses connexions ; une fiche sans pseudo vaut retrait côté interface ; le balayage retire les fiches sans pseudo inactives depuis 20 min.

## Retrait

Règle `participants/$uid` : suppression permise aussi à tout participant de la salle (fiche avec pseudo). Règle `pseudos/$key` : suppression permise quand la fiche du titulaire n'a plus de pseudo après l'écriture, ce qui permet de retirer fiche et réservation en une écriture (`removeParticipantUpdate`). Le vote du retiré reste en base mais n'est plus compté (seuls les participants listés comptent).

## Jeux de cartes

Valeurs distinctes entre jeux : un vote suffit à connaître son échelle. Les calculs passent par les rangs (`scaleOf`, `isRankedCard`), la médiane est rendue en cartes. `changeDeckUpdate` = nouveau tour + `settings/deck`, en une écriture atomique, déjà permise par les règles du « Nouveau vote ».

## Lien du ticket

`rooms/<id>/story` : chaîne http(s) de 500 caractères au plus, vérifiée à la saisie, relue à l'affichage (jamais de `javascript:`), et par les règles. Il n'est pas effacé par « Nouveau vote » (on revote souvent la même story) ; la corbeille l'efface.
