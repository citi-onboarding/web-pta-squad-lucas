## Purpose

Displays prioritized high- and medium-risk customers with summary KPI cards, portfolio and segment filters, seller outreach contact registration and undo, and per-customer churn-risk band and reason on the customer card (`US-004`, `US-027`, `US-028`, `RN-08`, `RN-20`).

## ADDED Requirements

### Requirement: Prioritized churn-risk list and summary KPI cards

The system SHALL display on `/clientes-em-risco` the weekly recalculation date alongside three summary indicators (`Risco alto` count and 12-month BRL revenue, `Risco médio` count and 12-month BRL revenue, and `Já contatados` count out of listed customers this week) and a ranked table of `HIGH` and `MEDIUM` risk customers ordered from highest risk to lowest showing customer name and code, seller, risk band, plain-language main reason, last purchase date, 12-month BRL revenue, and outreach contact status.

#### Scenario: Manager or finance opens the risk list from the sidebar

- **WHEN** an authenticated `MANAGER` or `FINANCE` user selects `"Clientes em risco"` below `"Painel do comercial"` in the sidebar
- **THEN** the page displays the recalculation date, the three summary cards (`Risco alto`, `Risco médio`, `Já contatados`), and the table of high- and medium-risk customers ordered from highest risk to lowest with links to each customer's card

#### Scenario: Risk page follows the commercial dashboard's visual conventions

- **WHEN** an authorized user opens `/clientes-em-risco`
- **THEN** the page header shows the commercial dashboard's ERP synchronization pill, the customer search field has a magnifier, and the table uses bold main reasons and a colored dot before each risk label

#### Scenario: Commercial dashboard keeps its three tabs

- **WHEN** an authorized user opens `/painel`
- **THEN** the dashboard offers `"Semana"`, `"Clientes em atraso"`, and `"Evolução mensal"`, with churn risk available through the sidebar link

#### Scenario: Empty state and error recovery

- **WHEN** no customers match the active risk query or loading fails with a server error
- **THEN** an empty result displays a clear empty-state message, a failed request displays an alert with `"Tentar novamente"` that reloads on click, and a `401` response re-evaluates session identity

### Requirement: Filtering by customer text, seller portfolio, and segment

The system SHALL allow filtering the churn-risk list by customer name or code search and by customer segment (`Todos os segmentos`), and SHALL additionally allow `MANAGER` and `FINANCE` users to filter by seller portfolio (`Todas as carteiras`) while showing `SELLER` users high- and medium-risk customers from their own portfolio without exposing cross-portfolio selectors (`RN-08`, `US-028`).

#### Scenario: Manager filters by seller portfolio, segment, and search query

- **WHEN** a `MANAGER` selects a seller in `"Carteira"`, selects a segment in `"Segmento"`, or types a customer name or code in `"Buscar cliente"`
- **THEN** the displayed list and summary counts update to show only matching at-risk customers

#### Scenario: Seller sees only own portfolio

- **WHEN** an authenticated `SELLER` opens `/clientes-em-risco`
- **THEN** the page displays high- and medium-risk customers from that seller's portfolio and omits the cross-portfolio selector, while `ADMIN` users are denied access (`"Você não tem acesso a esta página"`)

### Requirement: Recording and undoing seller outreach contact

The system SHALL allow recording that a seller contacted an at-risk customer via `"Vendedor já ligou"`. When the API confirms the operation, the blue `"Já contatados"` card SHALL increment and the same row SHALL display `"Contato registrado"`, the contact date, the recording user's name, and `"Desfazer"`. Confirmed undo SHALL restore the original button and decrement the card without a page reload.

#### Scenario: Registering contact and undoing registration

- **WHEN** an authorized user clicks `"Vendedor já ligou"` on an uncontacted customer row and subsequently clicks `"Desfazer"`
- **THEN** clicking `"Vendedor já ligou"` increments `"Já contatados"` and shows `"Contato registrado"` with the formatted date, user name, and `"Desfazer"`, and clicking `"Desfazer"` restores `"Vendedor já ligou"` and decrements `"Já contatados"`

### Requirement: Customer card displays calculated churn risk

The system SHALL display on the customer card (`/clientes/:id`) the customer's churn-risk band (`Alto`, `Médio`, or `Baixo`), plain-language main reason, and calculation date when calculated, or `"Ainda não disponível."` when no churn risk has been calculated (`US-004`, `RN-20`).

#### Scenario: Customer card shows risk band, main reason, and calculation date

- **WHEN** an authorized user opens `/clientes/:id` for a customer with a calculated churn risk
- **THEN** the `"Risco de perda"` section displays the formatted risk band, the main reason, and the calculation date

### Requirement: Prototype detail at the risk-list entry

The risk list SHALL highlight hovered rows with the overdue-list hover color in light mode and highlight the focused customer link's row. It SHALL open a risk-specific customer detail from the customer link.

#### Scenario: Read the customer detail from the risk list

- **WHEN** a reader activates the customer link by click or keyboard
- **THEN** the detail shows identity and credit cards, the calculated risk and dates, overdue title count and total, and authorized portal orders with their date, status and amount
- **AND** the back link returns to the risk list

#### Scenario: Continue to orders or triage

- **WHEN** an authorized reader activates the new-order link
- **THEN** the existing order builder opens with that customer selected
- **AND** the triage link navigates to the existing triage page for roles with access

#### Scenario: Access the detail on desktop and mobile

- **WHEN** the detail renders at desktop or 390 px
- **THEN** the page has no horizontal viewport overflow and passes WCAG 2.1 AA automated checks
