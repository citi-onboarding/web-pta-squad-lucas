## Purpose

Presents weekly commercial revenue, week-over-week comparison, seller and state breakdowns, week selection, and live ERP synchronization status on `/painel` for authenticated managers and finance users.

## ADDED Requirements

### Requirement: Weekly revenue total and previous-week comparison

The system SHALL display on `/painel` the selected week's total revenue formatted in BRL alongside the comparison against the immediately preceding week in both value and percentage variation, including the calendar day intervals of both weeks.

#### Scenario: Positive or negative variation against previous week

- **WHEN** an authenticated `MANAGER` or `FINANCE` user opens `/painel` and the weekly revenue response has non-zero previous-week revenue
- **THEN** the page displays both weeks' totals formatted in BRL, the formatted percentage variation relative to the previous week, and both week intervals (`dd/MM a dd/MM`)

#### Scenario: Zero revenue in previous week

- **WHEN** the selected week has `previousWeekCents` equal to `0` and `changePct` equal to `null`
- **THEN** the page displays both weeks' totals formatted in BRL, including zero for the previous week, shows both week intervals, and informs the user that there is no previous-week revenue to compare against (`"Sem semana anterior para comparar"`)

### Requirement: Weekly revenue breakdowns by seller and by state

The system SHALL display the selected week's revenue grouped by seller and by customer state (`UF`), ordered from highest revenue to lowest, showing each group's formatted BRL revenue and percentage share of the weekly total.

#### Scenario: Seller and state breakdowns populated

- **WHEN** the selected week contains issued receivables across multiple sellers and states
- **THEN** the page renders each seller's name, BRL revenue, and proportional share alongside the state table (`Estado`, `Faturamento da semana`, `Participação`) ordered from highest revenue to lowest

#### Scenario: Selected week has no issued receivables

- **WHEN** the selected week has `totalCents` equal to `0` and empty seller and state breakdowns
- **THEN** the page displays `R$ 0,00` for the weekly total and clear empty-state messages for the seller and state breakdowns

### Requirement: Week selection and automatic post-synchronization refresh

The system SHALL allow users on `/painel` to choose another week (including stepping to adjacent weeks or picking a specific date such as a week crossing `01/10/2026`) and SHALL automatically refresh both the weekly revenue data and the ERP synchronization timestamp without requiring a manual page reload.

#### Scenario: Choosing another week updates the figures

- **WHEN** the user selects another week on `/painel` (such as `2026-09-28`, crossing `01/10/2026`, or steps to the previous week)
- **THEN** the system requests weekly revenue for that `weekStart` and updates the total, comparison, seller breakdown, and state breakdown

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
