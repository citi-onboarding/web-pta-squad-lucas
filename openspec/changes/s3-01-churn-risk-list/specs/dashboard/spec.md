## ADDED Requirements

### Requirement: Dashboard rows that open nothing are not highlighted

The rows of the seller revenue list and of the state revenue table on `/painel` SHALL NOT change their background on pointer hover, because choosing them opens nothing. A highlight would suggest an action that does not exist. Rows that navigate somewhere, such as the churn-risk list, keep their hover feedback.

#### Scenario: Hovering a seller or state row keeps its colour

- **GIVEN** a manager on `/painel` at 1280 px with the weekly revenue loaded
- **WHEN** the pointer rests on the first seller row and then on the first state row
- **THEN** each row keeps the background colour it had before the hover
