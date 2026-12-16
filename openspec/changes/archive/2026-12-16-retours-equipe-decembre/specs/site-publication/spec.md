## ADDED Requirements

### Requirement: Règles des nouveaux réglages
Les règles de la base SHALL accepter `settings/deck` (`points` ou `tshirt`), `story` (adresse http(s) de 500 caractères au plus, salle active), les votes XS à XL, et refuser toute autre valeur. Ces changements SHALL rester compatibles avec les navigateurs encore sur la version précédente.

#### Scenario: Lien dangereux
- **WHEN** un navigateur écrit `javascript:alert(1)` comme lien du ticket
- **THEN** la base refuse l'écriture
