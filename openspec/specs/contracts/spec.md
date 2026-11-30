# contracts Specification

## Purpose

Let the commercial manager see every supply contract with its notice deadline and a plain-language status, so that notices to customers are sent in time.

## Requirements

### Requirement: Contract table columns

The contracts page SHALL show one row per contract returned by the API, with the customer name and code, the contract number, the end of validity, the notice period in days, the notice deadline and the status text.

#### Scenario: Row content

- **WHEN** the API returns a contract with customer "Construtora Maracatu Ltda" (code "C0032"), number "CF-2025-014", end of validity "2026-11-30", notice period 30 and notice deadline "2026-10-31"
- **THEN** the page shows a row with the customer name and code, "CF-2025-014", "30/11/2026", "30 dias" and "31/10/2026"

#### Scenario: Badges next to the contract number

- **WHEN** the API returns a contract with an amendment and automatic renewal
- **THEN** the row shows the badges "com aditivo" and "renov. automática" next to the contract number

#### Scenario: No badges

- **WHEN** the API returns a contract without an amendment and without automatic renewal
- **THEN** the row shows neither badge

#### Scenario: Only the applicable badge

- **WHEN** the API returns a contract with an amendment and without automatic renewal
- **THEN** the row shows "com aditivo" and does not show "renov. automática"

### Requirement: Page explanation

The page SHALL show, below its title, a subtitle that explains the order of the list and how the notice deadline is obtained.

#### Scenario: Subtitle

- **WHEN** the contracts page is shown
- **THEN** the page shows "Ordenados pela data limite de aviso mais próxima. Data limite = fim da vigência − aviso prévio."

### Requirement: Date display

The page SHALL show every date as DD/MM/AAAA, using the calendar day received from the API, regardless of the time zone of the browser.

#### Scenario: Calendar day is preserved

- **WHEN** the API returns the date "2026-11-30" and the browser time zone is behind UTC
- **THEN** the page shows "30/11/2026"

#### Scenario: Calendar day is preserved ahead of UTC

- **WHEN** the API returns the date "2026-01-01" and the browser time zone is ahead of UTC
- **THEN** the page shows "01/01/2026"

### Requirement: Status text

The page SHALL build the status text from the status code returned by the API: "Vencido" for an expired contract, "Prazo de aviso vencido" for a contract past its notice deadline, "Avisar até DD/MM/AAAA" using the notice deadline for a contract to notify, and "Em dia" for a contract on track.

#### Scenario: Expired

- **WHEN** the API returns a contract with status code `EXPIRED`
- **THEN** the row shows "Vencido"

#### Scenario: Notice deadline passed

- **WHEN** the API returns a contract with status code `NOTICE_OVERDUE`
- **THEN** the row shows "Prazo de aviso vencido"

#### Scenario: Notify by the deadline

- **WHEN** the API returns a contract with status code `NOTIFY_BY` and notice deadline "2026-12-15"
- **THEN** the row shows "Avisar até 15/12/2026"

#### Scenario: On track

- **WHEN** the API returns a contract with status code `ON_TRACK`
- **THEN** the row shows "Em dia"

### Requirement: Status legend

The page SHALL show a legend that explains the four statuses whenever the list is shown.

#### Scenario: Legend with the list

- **WHEN** the API returns at least one contract
- **THEN** the page shows a legend with "Em dia", "Avisar até", "Prazo de aviso vencido" and "Vencido", each with its meaning

#### Scenario: No legend without a list

- **WHEN** the page is loading, failed to load, or the list is empty
- **THEN** the page does not show the legend

### Requirement: API order is preserved

The page SHALL list the contracts in the order returned by the API and SHALL NOT reorder them.

#### Scenario: Order kept

- **WHEN** the API returns contracts A, B and C in that order
- **THEN** the rows appear as A, B and C

### Requirement: Loading state

The page SHALL tell the user that the contracts are loading until the API answers.

#### Scenario: Waiting for the API

- **WHEN** the request to the API has not answered yet
- **THEN** the page shows "Carregando contratos…" and no table

### Requirement: Error state

The page SHALL, when the contracts cannot be loaded, say what went wrong in Portuguese and ask the user to try again, and SHALL offer an action to retry. The page SHALL NOT show a table or the legend in this state.

#### Scenario: Server error

- **WHEN** the API answers with a server error
- **THEN** the page shows an alert "Não foi possível carregar os contratos." followed by "O servidor não conseguiu responder corretamente. Tente novamente em instantes."

#### Scenario: Connection failure

- **WHEN** the request fails without an answer from the server
- **THEN** the page shows an alert "Não foi possível carregar os contratos." followed by "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente."

#### Scenario: Browser reports being offline

- **WHEN** the browser reports being offline and the request fails
- **THEN** the page shows the connection failure alert instead of staying on the loading state

#### Scenario: Unexpected response shape

- **WHEN** the API answers 200 with data that does not match the contract, such as an unknown status code or a malformed date
- **THEN** the page shows the server error alert and no table

#### Scenario: Retry succeeds

- **WHEN** the page shows the error alert and the user activates "Tentar novamente" and the API then returns contracts
- **THEN** the alert disappears and the table is shown

### Requirement: Empty state

The page SHALL tell the user that there are no contracts when the API returns an empty list.

#### Scenario: No contracts

- **WHEN** the API returns an empty list
- **THEN** the page shows "Nenhum contrato cadastrado." and no table

### Requirement: Manager-only access

The contracts page and its menu item SHALL be available only to a signed-in manager. Seller, finance and administrator users SHALL NOT see the menu item and SHALL be blocked on the page route. This requirement depends on the role protection of the authentication change and is verified after the rebase on it.

#### Scenario: Manager sees the menu item and the page

- **WHEN** a manager is signed in and opens the menu
- **THEN** the menu shows the contracts item, and opening it shows the contracts page with the list

#### Scenario: Seller is blocked

- **WHEN** a seller is signed in
- **THEN** the menu does not show the contracts item, and opening the contracts route shows the access blocked outcome of the authentication change instead of the list

#### Scenario: Finance user is blocked

- **WHEN** a finance user is signed in
- **THEN** the menu does not show the contracts item, and opening the contracts route shows the access blocked outcome of the authentication change instead of the list

#### Scenario: Administrator is blocked

- **WHEN** an administrator is signed in
- **THEN** the menu does not show the contracts item, and opening the contracts route shows the access blocked outcome of the authentication change instead of the list

#### Scenario: Server refuses the role

- **WHEN** the API answers 403 to a request for the list
- **THEN** the page shows the server error alert, with the reason of the shared failure messages and without the server text, and no table or legend

#### Scenario: Session ended while the page is open

- **WHEN** the API answers 401 to a request for the list
- **THEN** the application checks the identity again and, as the session has ended, takes the user to the sign-in screen without showing any contract data
