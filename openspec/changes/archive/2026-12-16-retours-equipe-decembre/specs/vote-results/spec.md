## ADDED Requirements

### Requirement: Résultats en tailles de t-shirt
En jeu « T-shirt », médiane, histogramme, votes extrêmes, écart important et consensus SHALL utiliser l'ordre XS < S < M < L < XL comme l'échelle des story points.

#### Scenario: Médiane en tailles
- **GIVEN** des votes S, M, M, XL
- **WHEN** les cartes sont révélées
- **THEN** la médiane affichée est « M », et l'histogramme montre S, M, L (0), XL
