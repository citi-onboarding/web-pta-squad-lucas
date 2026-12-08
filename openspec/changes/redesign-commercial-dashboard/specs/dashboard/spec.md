## ADDED Requirements

### Requirement: Weekly tab layout

The "Semana" tab SHALL show, in this order: the week selector; the weekly revenue card beside the customers at risk card, the revenue card taking the larger share of the row on wide screens; the pending items panel; and the seller and state breakdowns side by side on wide screens. Below the wide breakpoint every block SHALL take the full width, one under the other in the same order, with no horizontal page scroll at 390 px.

#### Scenario: Wide screen

- **WHEN** a `MANAGER` opens `/painel` at 1280 px
- **THEN** the selector, then "Faturamento semanal" beside "Clientes em risco", then "Pendências operacionais", then the sellers beside the states are shown

#### Scenario: Narrow screen

- **WHEN** the same page is viewed at 390 px
- **THEN** the blocks are stacked in the same order and there is no horizontal page scroll

### Requirement: Notices banner

Between the sentence below the greeting and the tabs, the dashboard SHALL show a banner named "Avisos que pedem ação" whenever there is a pending notice, reading "1 aviso pede ação" or "N avisos pedem ação" followed by its parts, and offering "Ver contratos", which opens `/contratos` with no filter. Today the only part SHALL be the contracts to notify: "1 contrato para avisar" or "N contratos para avisar", counted as the contracts whose status code returned by the contracts API is `NOTIFY_BY` or `NOTICE_OVERDUE`; the page MUST NOT recompute a status. The banner SHALL NOT be shown while the contracts load, when they cannot be read, or when nothing is pending, and MUST NOT present an invented notice.

#### Scenario: Contracts to notify

- **WHEN** the contracts API returns two `NOTIFY_BY`, one `NOTICE_OVERDUE` and four `ON_TRACK` contracts
- **THEN** the banner reads "3 avisos pedem ação · 3 contratos para avisar" with "Ver contratos"

#### Scenario: Nothing pending

- **WHEN** every contract returned is `ON_TRACK` or `EXPIRED`, or the list is empty
- **THEN** no banner is shown

#### Scenario: Contracts unavailable

- **WHEN** the contracts request is pending or fails
- **THEN** no banner is shown and the rest of the dashboard works

#### Scenario: Finance is refused the contracts list

- **GIVEN** a signed-in `FINANCE` user opens `/painel`
- **WHEN** the contracts request returns `403`
- **THEN** no notices banner or contracts shortcut is shown, and "Contratos para avisar" shows "Indisponível no momento"

#### Scenario: Open the contracts

- **WHEN** the user activates "Ver contratos" in the banner
- **THEN** `/contratos` opens with no search or status filter applied

### Requirement: Customers at risk card

Beside the weekly revenue, "Clientes em risco" SHALL summarize the current high- and medium-risk customers returned by the risk API. Its donut chart SHALL display the total in the center, red and amber segments proportional to the band counts, a text legend, and a link to the risk list. Changing the selected week SHALL affect revenue only.

#### Scenario: Risk classification is available

- **WHEN** a `MANAGER` or `FINANCE` user opens the "Semana" tab
- **THEN** the donut shows the risk total and each band count from the API
- **AND** an empty list shows zero with a neutral ring

#### Scenario: Risk classification is unavailable

- **WHEN** the risk API fails
- **THEN** the card reports that classification is unavailable and offers the link without inventing a count

#### Scenario: Static revenue breakdowns

- **WHEN** the pointer moves over a seller or state revenue row
- **THEN** the row background stays unchanged

### Requirement: Pending items panel

Below the weekly revenue, a region named "Pendências operacionais" SHALL show three figures on one surface, each with its label, a decorative dot, a value and a detail:

- "Clientes em atraso": the current number of overdue customers across all portfolios, detailed as "R$ X em títulos vencidos" with the sum of their overdue amounts, whatever week is selected; the whole cell SHALL open the "Clientes em atraso" tab through "Ver clientes em atraso";
- "Contratos para avisar": the number of `NOTIFY_BY` and `NOTICE_OVERDUE` contracts, detailed as "N até dd/mm" (the nearest notice deadline among the `NOTIFY_BY` contracts) and "M com prazo vencido", joined by "e" and omitting a part that is zero, or "Nenhum aviso pendente"; the whole cell SHALL open `/contratos` through "Ver contratos";
- "Pedidos no financeiro": "—" and "Indisponível no momento", with no shortcut, until the API offers that figure to the manager.

While a figure loads it SHALL show "—" and "Carregando…", and when it fails "—" and "Indisponível no momento", without a shortcut. Only cells with a shortcut SHALL change their appearance when pointed at; the others MUST NOT act as controls.

#### Scenario: Figures with shortcuts

- **GIVEN** the overdue answer has 3 customers owing R$ 1.250,50 and the contracts answer has two `NOTIFY_BY` contracts, the nearest due on 15/12, and one `NOTICE_OVERDUE`
- **WHEN** the "Semana" tab is shown
- **THEN** "Clientes em atraso" shows "3" and "R$ 1.250,50 em títulos vencidos", and "Contratos para avisar" shows "3" and "2 até 15/12 e 1 com prazo vencido"

#### Scenario: Open the overdue tab from the panel

- **WHEN** the user clicks anywhere in the "Clientes em atraso" cell
- **THEN** the "Clientes em atraso" tab becomes the current one

#### Scenario: Open the contracts from the panel

- **WHEN** the user activates "Ver contratos" in the panel
- **THEN** `/contratos` opens

#### Scenario: Overdue figures as the current situation

- **WHEN** the user selects an earlier week
- **THEN** "Clientes em atraso" keeps the current number and amount

#### Scenario: Figure unavailable

- **WHEN** the overdue or the contracts request fails
- **THEN** that cell shows "—" and "Indisponível no momento", has no shortcut and does not change when pointed at, while the other cells and the weekly revenue are still shown

#### Scenario: Orders waiting for finance

- **WHEN** the "Semana" tab is shown
- **THEN** "Pedidos no financeiro" shows "—" and "Indisponível no momento" with no shortcut

#### Scenario: No contract notice

- **WHEN** no contract is `NOTIFY_BY` or `NOTICE_OVERDUE`
- **THEN** "Contratos para avisar" shows "0" and "Nenhum aviso pendente"

## MODIFIED Requirements

### Requirement: Weekly revenue total and previous-week comparison

The system SHALL display on `/painel`, in the "Semana" tab, a section "Faturamento semanal" with:

- "Semana atual · dd mmm – dd mmm" and the selected week's total revenue in BRL as the main figure;
- the variation against the immediately preceding week, as "+Y%" or "−Y%" with an arrow and "em relação à semana anterior", in the success colour for a rise and the danger colour for a fall; "Sem variação em relação à semana anterior" when the totals are equal, "Semana anterior sem faturamento" when the previous week is zero and the selected one is not, and "Sem faturamento nas duas semanas" when both are zero, these three in a neutral colour and without an arrow;
- after a divider, "Semana anterior · dd mmm – dd mmm" with the previous week's total in BRL on one side and "Diferença" with the absolute difference as "+ R$ X", "− R$ X" or "R$ 0,00", in the same semantic colour, on the other.

The section MUST NOT show comparison bars, a legend or calendar icons. The selected week SHALL be named on the week selector as "30 nov – 06 dez, 2026", with both years when the week crosses a year. The current week SHALL show its figures so far, compared with the whole previous week, without a notice that the week is in progress. The percentage SHALL come from the API and MUST NOT be computed when the API answers `null`.

#### Scenario: Positive or negative variation against previous week

- **WHEN** an authenticated `MANAGER` or `FINANCE` user opens `/painel` and the weekly revenue response has non-zero previous-week revenue
- **THEN** the page displays both weeks' totals formatted in BRL, the signed percentage with "em relação à semana anterior" in the colour of a rise or a fall, the signed difference in reais under "Diferença", and both week intervals as "dd mmm – dd mmm"

#### Scenario: Zero revenue in previous week

- **WHEN** the selected week has `previousWeekCents` equal to `0`, a non-zero total and `changePct` equal to `null`
- **THEN** the page displays both weeks' totals formatted in BRL, including zero for the previous week, shows both intervals, and informs "Semana anterior sem faturamento" without a percentage or an arrow

#### Scenario: No variation

- **WHEN** both weeks have the same non-zero total
- **THEN** "Sem variação em relação à semana anterior" is shown in a neutral colour and "Diferença" shows "R$ 0,00"

#### Scenario: No revenue in both weeks

- **WHEN** both totals are `0` and `changePct` is `null`
- **THEN** the main figure is `R$ 0,00` with "Sem faturamento nas duas semanas" and no percentage

#### Scenario: Current week without a notice

- **WHEN** the selected week is the current week
- **THEN** its figures so far are compared with the whole previous week and no notice says that the week is in progress

### Requirement: Weekly revenue breakdowns by seller and by state

The system SHALL display the selected week's revenue grouped by seller and by customer state (`UF`), ordered from highest revenue to lowest, showing each group's formatted BRL revenue and percentage share of the weekly total. Every revenue value, including each seller's, SHALL keep cent precision in the `R$ 1.234,56` format, and each seller SHALL show its percentage share of the weekly total as text.

Sellers SHALL be in a section "Faturamento por vendedor" with the count "1 vendedor" or "N vendedores" and the column header "Vendedor", "Faturamento da semana" and "Participação", each seller with a bar starting at zero on one scale where the seller with the highest revenue fills the track; the leader's bar SHALL be amber and the others navy. States SHALL be in a section "Faturamento por estado" with the count of states and a table with `Estado`, `Faturamento da semana` and `Participação`; a known state SHALL show its name followed by its code (such as "Pernambuco PE") and any other value SHALL be shown as received. Without data the sections SHALL say "Sem faturamento por vendedor nesta semana." and "Sem faturamento por estado nesta semana.".

#### Scenario: Seller and state breakdowns populated

- **WHEN** the selected week contains issued receivables across multiple sellers and states
- **THEN** the page renders each seller's name, BRL revenue, and proportional share under the seller column header, alongside the state table (`Estado`, `Faturamento da semana`, `Participação`), both ordered from highest revenue to lowest

#### Scenario: Seller revenue keeps cents and shows its share

- **WHEN** a seller's weekly revenue is `75030` cents with a `60` percent share
- **THEN** the seller shows `R$ 750,30` and `60%`, and the seller values add up to the weekly total shown

#### Scenario: Selected week has no issued receivables

- **WHEN** the selected week has `totalCents` equal to `0` and empty seller and state breakdowns
- **THEN** the page displays `R$ 0,00` for the weekly total and the messages "Sem faturamento por vendedor nesta semana." and "Sem faturamento por estado nesta semana."

#### Scenario: Bars on the leader's scale

- **WHEN** two sellers have `100000` and `50000` cents
- **THEN** the first bar fills its track in amber and the second fills half of it in navy

#### Scenario: State names

- **WHEN** the states are `PE` and `XX`
- **THEN** the table shows "Pernambuco" with "PE", and "XX" as received

### Requirement: Week selection and automatic post-synchronization refresh

The system SHALL allow users on `/painel` to choose another week (including stepping to adjacent weeks with "Semana anterior" and "Próxima semana", or picking a specific date such as a week crossing `01/10/2026` from a calendar opened by a button named "Escolher a semana" followed by the week shown) and SHALL automatically refresh both the weekly revenue data and the ERP synchronization timestamp without requiring a manual page reload. A chosen date SHALL be requested as the Monday of its week. The user SHALL NOT be able to choose a week after the current week: the next-week action SHALL be unavailable on the current week and the date picker SHALL not offer days after today in `America/Recife`. After another week is chosen, "Voltar à semana atual" SHALL be offered and SHALL return to the current week.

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
- **THEN** the dashboard automatically updates the displayed weekly revenue figures and the synchronization timestamp shown in the frame header

#### Scenario: Back to the current week

- **WHEN** the user steps to the previous week and then chooses "Voltar à semana atual"
- **THEN** the current week is requested and shown, and "Voltar à semana atual" is no longer offered

## REMOVED Requirements

### Requirement: Prototype-aligned weekly summary layout

**Reason**: João replaced the prototype card, its arrow, its comparison bars and the blank half reserved for the risk card by the "Faturamento semanal" section and the "Clientes em risco" card (visual acceptance of 2026-12-06).

**Migration**: Tests and e2e that look for the comparison bars, the "vs semana anterior" wording or the reserved column move to the scenarios of "Weekly revenue total and previous-week comparison", "Customers at risk card" and "Weekly tab layout".

### Requirement: Overdue summary below seller revenue

**Reason**: The pale red card below the sellers became the "Clientes em atraso" figure of the pending items panel, labelled as the current situation and opening the overdue tab.

**Migration**: Tests of the overdue card move to the "Pending items panel" scenarios; its retry is replaced by the unavailable text, and the full list with retry stays in the "Clientes em atraso" tab.
