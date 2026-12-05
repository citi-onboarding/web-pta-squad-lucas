## Purpose

Presents weekly commercial revenue, week-over-week comparison, seller and state breakdowns, week selection, and live ERP synchronization status on `/painel` for authenticated managers and finance users.

## ADDED Requirements

### Requirement: Prototype-aligned weekly summary layout

The weekly view SHALL show the revenue card with an upward-trending arrow in its upper-right corner, a prominent selected-week total, the preceding week's BRL total, and two horizontal comparison bars with date ranges. The percentage message SHALL use the wording "<percentage> vs semana anterior", with negative variation in red. On desktop the card SHALL occupy the left half of a two-column row, leaving the right half blank for the future customer-risk card. On narrow screens the revenue card SHALL use the available width.

#### Scenario: Negative weekly comparison follows the prototype

- **WHEN** the selected week's variation is negative
- **THEN** the revenue card displays the signed percentage followed by "vs semana anterior" in red, both BRL totals, both date ranges, an amber selected-week bar, a pale blue previous-week bar, and the upward-trending arrow

#### Scenario: Desktop space is reserved for the customer-risk card

- **WHEN** the weekly view is displayed on desktop or a narrow screen
- **THEN** desktop leaves the right half of the revenue row blank and the narrow screen uses its full available width without horizontal overflow

### Requirement: Overdue summary below seller revenue

The weekly view SHALL show a pale red "Clientes em atraso" card immediately below seller revenue and before state revenue, displaying the current overdue customer count and BRL overdue balance from the existing overdue-customer data across all portfolios. On desktop this card SHALL occupy the first of three equal columns, reserving two blank positions for future contract and finance-order cards. Overdue figures SHALL represent current outstanding debt independently of the selected revenue week. Loading, errors with retry, and zero balances SHALL be represented explicitly.

#### Scenario: Current overdue totals appear beneath sellers

- **WHEN** overdue customer data loads successfully in the weekly view
- **THEN** the card displays the customer count and summed overdue balance followed by "em títulos vencidos" below seller revenue, with two blank desktop positions beside it and state revenue below

#### Scenario: No overdue customers

- **WHEN** the overdue response contains no customers
- **THEN** the card displays zero customers and a zero BRL overdue balance

#### Scenario: Overdue request fails and recovers

- **WHEN** overdue loading is pending or fails
- **THEN** the card displays a loading status or an error with retry, and successful retry displays the real overdue totals

### Requirement: Weekly revenue total and previous-week comparison

The system SHALL display on `/painel` the selected week's total revenue formatted in BRL alongside the comparison against the immediately preceding week in both value and percentage variation, including the calendar day intervals of both weeks.

#### Scenario: Positive or negative variation against previous week

- **WHEN** an authenticated `MANAGER` or `FINANCE` user opens `/painel` and the weekly revenue response has non-zero previous-week revenue
- **THEN** the page displays both weeks' totals formatted in BRL, the formatted percentage variation relative to the previous week, and both week intervals (`dd/MM a dd/MM`)

#### Scenario: Zero revenue in previous week

- **WHEN** the selected week has `previousWeekCents` equal to `0` and `changePct` equal to `null`
- **THEN** the page displays both weeks' totals formatted in BRL, including zero for the previous week, shows both week intervals, and informs the user that there is no previous-week revenue to compare against (`"Sem semana anterior para comparar"`)

### Requirement: Weekly revenue breakdowns by seller and by state

The system SHALL display the selected week's revenue grouped by seller and by customer state (`UF`), ordered from highest revenue to lowest, showing each group's formatted BRL revenue and percentage share of the weekly total. Every revenue value, including each seller's, SHALL keep cent precision in the `R$ 1.234,56` format, and each seller SHALL show its percentage share of the weekly total as text.

#### Scenario: Seller and state breakdowns populated

- **WHEN** the selected week contains issued receivables across multiple sellers and states
- **THEN** the page renders each seller's name, BRL revenue, and proportional share alongside the state table (`Estado`, `Faturamento da semana`, `Participação`) ordered from highest revenue to lowest

#### Scenario: Seller revenue keeps cents and shows its share

- **WHEN** a seller's weekly revenue is `75030` cents with a `60` percent share
- **THEN** the seller shows `R$ 750,30` and `60%`, and the seller values add up to the weekly total shown

#### Scenario: Selected week has no issued receivables

- **WHEN** the selected week has `totalCents` equal to `0` and empty seller and state breakdowns
- **THEN** the page displays `R$ 0,00` for the weekly total and clear empty-state messages for the seller and state breakdowns

### Requirement: Week selection and automatic post-synchronization refresh

The system SHALL allow users on `/painel` to choose another week (including stepping to adjacent weeks or picking a specific date such as a week crossing `01/10/2026`) and SHALL automatically refresh both the weekly revenue data and the ERP synchronization timestamp without requiring a manual page reload. A chosen date SHALL be requested as the Monday of its week. The user SHALL NOT be able to choose a week after the current week: the next-week action SHALL be unavailable on the current week and the date picker SHALL not offer days after today in `America/Recife`.

#### Scenario: Choosing another week updates the figures

- **WHEN** the user selects another week on `/painel` (such as `2026-09-28`, crossing `01/10/2026`, or steps to the previous week)
- **THEN** the system requests weekly revenue for that `weekStart` and updates the total, comparison, seller breakdown, and state breakdown

#### Scenario: A chosen date requests its week

- **WHEN** the user picks Wednesday `2026-09-30`
- **THEN** the system requests weekly revenue for `weekStart=2026-09-28`

#### Scenario: No week after the current week

- **WHEN** the dashboard shows the current week
- **THEN** “Próxima semana” is unavailable and the date picker does not offer days after today

#### Scenario: Automatic refresh updates numbers and synchronization time

- **WHEN** a background refresh interval elapses after a new ERP synchronization completes
- **THEN** the dashboard automatically updates the displayed weekly revenue figures and the synchronization timestamp shown on `/painel`

### Requirement: Dashboard section navigation, error recovery, and role restriction

The system SHALL open `/painel` on the `"Semana"` section by default for `MANAGER` and `FINANCE` users, allow switching between `"Semana"` and `"Clientes em atraso"` while keeping `"Evolução mensal"` marked as unavailable (`Em breve`), recover from load errors via retry, and refuse `/painel` to `SELLER` and `ADMIN` users.

#### Scenario: Switching between Semana and Clientes em atraso

- **WHEN** a `MANAGER` or `FINANCE` user opens `/painel`, views `"Semana"`, clicks `"Clientes em atraso"`, and then clicks `"Semana"`
- **THEN** the dashboard switches cleanly to the overdue customers list and back to the weekly revenue view while keeping `"Evolução mensal"` disabled as `"Em breve"`

#### Scenario: Failed load recovers on retry and unauthorized triggers session check

- **WHEN** loading weekly revenue fails with a server error and the user clicks `"Tentar novamente"`
- **THEN** the page displays an alert with the failure reason and loads the weekly revenue upon retry; if the API responds `401`, session identity is re-evaluated

#### Scenario: Seller and administrator roles denied access

- **WHEN** an authenticated `SELLER` or `ADMIN` user navigates to `/painel`
- **THEN** the system displays `"Você não tem acesso a esta página"` and fetches no weekly revenue data
