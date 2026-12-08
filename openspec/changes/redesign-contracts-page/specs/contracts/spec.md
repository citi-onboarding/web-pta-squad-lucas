## ADDED Requirements

### Requirement: Status indicators

When the API returns at least one contract, the page SHALL show four indicators counted from the status code of every contract received, whatever the search or filter: "Contratos vencidos" (`EXPIRED`), "Avisos vencidos" (`NOTICE_OVERDUE`), "Próximos avisos" (`NOTIFY_BY`) and "Em dia" (`ON_TRACK`). The page MUST NOT compute a status itself. The indicators SHALL NOT act as controls and MUST NOT change their appearance when pointed at. They SHALL NOT be shown while loading, after a failure or with an empty list.

#### Scenario: Counts by status

- **WHEN** the API returns two `EXPIRED`, one `NOTIFY_BY` and three `ON_TRACK` contracts
- **THEN** the indicators show 2, 0, 1 and 3

#### Scenario: Counts ignore the search

- **WHEN** the user searches for a text that matches one contract
- **THEN** the indicators keep the counts of every contract received

#### Scenario: Indicators are not interactive

- **WHEN** the pointer rests on an indicator
- **THEN** its background and text do not change and it does not receive focus by keyboard

### Requirement: Contracts section with its count

The table SHALL be in a section headed "Contratos de fornecimento" that shows "1 contrato" or "N contratos" for the list received, and "N de M contratos" while a search or filter hides rows. Each status text SHALL be preceded by a decorative dot that repeats it, so that the meaning never depends on colour.

#### Scenario: Count without filters

- **WHEN** the API returns 12 contracts and nothing is typed or chosen
- **THEN** the section shows "12 contratos"

#### Scenario: Count while filtering

- **WHEN** the user filters 12 contracts down to 3
- **THEN** the section shows "3 de 12 contratos"

### Requirement: Search and status filter

The section SHALL offer a search field named "Buscar cliente ou contrato" that keeps the rows whose customer name, customer code or contract number contains the trimmed text, ignoring letter case, and a control named "Situação" with "Todas as situações", "Vencido", "Prazo de aviso vencido", "Avisar até a data limite" and "Em dia", which keeps the rows of the chosen status code. Both SHALL apply together, only hide rows, keep the API order, and MUST NOT send a request. When no row is left the page SHALL announce "Nenhum contrato encontrado." in the section.

#### Scenario: Search by contract number

- **WHEN** the user types "cf-2025-014"
- **THEN** only the contract "CF-2025-014" is shown and no request is made

#### Scenario: Search by customer code

- **WHEN** the user types "C0032"
- **THEN** only the contracts of that customer are shown, in the API order

#### Scenario: Filter by status

- **WHEN** the user chooses "Avisar até a data limite"
- **THEN** only the `NOTIFY_BY` contracts are shown, in the API order

#### Scenario: Nothing found

- **WHEN** the search and the filter leave no row
- **THEN** "Nenhum contrato encontrado." is announced and the indicators are unchanged

## MODIFIED Requirements

### Requirement: Page explanation

The page SHALL show the title "Contratos e avisos" and, below it, the subtitle "Acompanhe a vigência dos contratos e os prazos de notificação.". The order of the list and how the notice deadline is obtained SHALL be explained in the status legend.

#### Scenario: Subtitle

- **WHEN** the contracts page is shown
- **THEN** the page shows the level-1 heading "Contratos e avisos" and "Acompanhe a vigência dos contratos e os prazos de notificação."

#### Scenario: Order and deadline explained

- **WHEN** the user opens "Entenda as situações dos contratos"
- **THEN** the page shows "Data limite = fim da vigência − aviso prévio. Os contratos são ordenados pela data limite de aviso mais próxima."

### Requirement: Status legend

Whenever the list is shown, the page SHALL offer below the table a disclosure "Entenda as situações dos contratos", closed by default, that opens a legend named "Legenda das situações" explaining the four statuses: "Em dia" (more than 30 days to the notice deadline), "Avisar até [data]" (30 days or fewer), "Prazo de aviso vencido" (the deadline passed and validity has not ended) and "Vencido" (validity ended), followed by the deadline formula and the order of the list.

#### Scenario: Legend with the list

- **WHEN** the API returns at least one contract and the user opens "Entenda as situações dos contratos"
- **THEN** the page shows a legend with "Em dia", "Avisar até", "Prazo de aviso vencido" and "Vencido", each with its meaning

#### Scenario: No legend without a list

- **WHEN** the page is loading, failed to load, or the list is empty
- **THEN** the page does not show the legend or its disclosure

#### Scenario: Legend closed by default

- **WHEN** the list is shown
- **THEN** "Entenda as situações dos contratos" is offered closed and can be opened by keyboard

### Requirement: API order is preserved

The page SHALL list the contracts in the order returned by the API and SHALL NOT reorder them, with or without a search or a status filter.

#### Scenario: Order kept

- **WHEN** the API returns contracts A, B and C in that order
- **THEN** the rows appear as A, B and C

#### Scenario: Order kept while filtering

- **WHEN** the API returns A, B and C and a filter hides B
- **THEN** the rows appear as A and C
