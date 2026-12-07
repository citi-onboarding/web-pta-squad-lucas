## ADDED Requirements

### Requirement: Ordering overdue customers

The "Clientes com títulos vencidos" section SHALL offer a control named "Ordenar por" with "Maior atraso", "Menor atraso", "Maior valor" and "Menor valor", starting on "Maior atraso". "Maior atraso" SHALL keep the order received from the server (largest delay first) and "Menor atraso" SHALL reverse it; "Maior valor" and "Menor valor" SHALL order by overdue amount, keeping the received order between equal amounts. Ordering SHALL apply only to the rows on screen, MUST NOT send a request and MUST NOT change the indicators.

#### Scenario: Default order

- **WHEN** an authorized user opens the "Clientes em atraso" tab
- **THEN** "Ordenar por" shows "Maior atraso" and the rows follow the order received

#### Scenario: Highest amount first

- **WHEN** the user chooses "Maior valor"
- **THEN** the rows are ordered from the largest overdue amount to the smallest, no request is made and the indicators are unchanged

#### Scenario: Lowest delay first

- **WHEN** the user chooses "Menor atraso"
- **THEN** the rows appear in the reverse of the order received

#### Scenario: Ordering with a search

- **WHEN** the user searches by name and chooses "Menor valor"
- **THEN** only the matching rows are shown, from the smallest overdue amount to the largest

### Requirement: Overdue indicators are not interactive

The three indicators of the "Clientes em atraso" tab SHALL NOT act as controls and MUST NOT change their appearance when pointed at.

#### Scenario: Pointer over an indicator

- **WHEN** the pointer rests on "Valor vencido"
- **THEN** its background and text do not change

## MODIFIED Requirements

### Requirement: Ranked overdue customers list and summary indicators

When an authorized user opens the "Clientes em atraso" tab of `/painel`, the system SHALL display three indicators computed from the rows on screen after the search: "Clientes em atraso" with the number of customers, detailed as "em N carteiras" ("em 1 carteira"); "Valor vencido" with their total overdue balance in BRL, detailed as "soma dos títulos vencidos"; and "Maior atraso" with the largest delay as "N dias", detailed by that customer's name, or "0 dias" and "Sem títulos vencidos" without rows. Below them, a section "Clientes com títulos vencidos" SHALL hold the search, the portfolio and the ordering controls and a table, ordered by default from the largest delay in days to the smallest, showing customer name and code, seller name ("Sem carteira" without one), overdue amount in BRL, and longest delay as "N dias". While another portfolio loads, the rows on screen SHALL stay, marked busy, until the answer arrives.

#### Scenario: Manager views overdue customers ordered from longest delay to shortest

- **WHEN** an authenticated `MANAGER` or `FINANCE` user opens `/painel`, chooses "Clientes em atraso" and overdue customers exist
- **THEN** the page displays the indicators with the totals in BRL and lists the overdue customers from the largest number of days late to the smallest, showing each customer's name, ERP code, seller name, formatted BRL overdue total, and maximum days late

#### Scenario: Empty state is shown when no overdue customers exist

- **WHEN** an authenticated `MANAGER` or `FINANCE` user opens the tab and no customers have overdue receivables
- **THEN** the page shows "Nenhum cliente com títulos vencidos.", "0 dias" and "Sem títulos vencidos"

#### Scenario: Error state allows retrying when loading fails

- **WHEN** loading overdue customers fails with a server or network error
- **THEN** the page displays "Não foi possível carregar os clientes em atraso." with the reason and a "Tentar novamente" action that re-requests the overdue customers list

#### Scenario: Indicators follow the search

- **WHEN** the list holds customers of two portfolios and the user searches for the name of one of them
- **THEN** the indicators show "1", "em 1 carteira", that customer's overdue amount and delay

### Requirement: Dashboard header

The dashboard SHALL have the level-1 heading "Painel do comercial" for assistive technology and SHALL greet the signed-in user as "Olá, " followed by their first name, with no gendered form; when the name is blank no greeting SHALL be shown. Below the greeting it SHALL show a sentence for the selected tab: "Faturamento da semana, comparação com a anterior e vendedores." for "Semana" and "Acompanhe os clientes com títulos vencidos e priorize a cobrança." for "Clientes em atraso", followed, when there is a pending notice, by the notices banner defined by the `dashboard` capability, above the tabs. The ERP status SHALL be shown only in the frame header and the page MUST NOT show a status of its own. The tabs SHALL be "Semana", the current one when the page opens, "Clientes em atraso", and "Evolução mensal" marked "Em breve", which MUST NOT act as a working control.

#### Scenario: Neutral greeting

- **WHEN** a user named "Fernanda Cavalcanti" or "Lucas Moura" opens `/painel`
- **THEN** the header greets "Olá, Fernanda" or "Olá, Lucas"

#### Scenario: ERP status in the header

- **WHEN** an authorized user opens `/painel` after a successful synchronization, or while the ERP is unavailable
- **THEN** the frame header shows "ERP sincronizado em" with the date and time, or "ERP fora do ar · dados de" with the time of the data shown, once, and the page has no status of its own

#### Scenario: Sections not delivered yet

- **WHEN** an authorized user views the dashboard sections
- **THEN** "Semana" is the current section, "Clientes em atraso" can be opened, and "Evolução mensal" is marked unavailable with "Em breve"

#### Scenario: Sentence follows the tab

- **WHEN** the user switches from "Semana" to "Clientes em atraso"
- **THEN** the sentence below the greeting becomes "Acompanhe os clientes com títulos vencidos e priorize a cobrança."
