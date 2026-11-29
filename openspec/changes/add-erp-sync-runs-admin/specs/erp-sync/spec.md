## Purpose

Tells every user of the web app how fresh the ERP data is and whether the ERP is
reachable, and gives administrators visibility into synchronization runs.

## ADDED Requirements

### Requirement: Administrator sync screen

The web app SHALL provide a screen titled `Sincronização com o ERP` at
`/sincronizacao`, rendered inside the application shell.

#### Scenario: Opening the screen

- **WHEN** a user opens `/sincronizacao`
- **THEN** the screen shows a level-1 heading `Sincronização com o ERP`

### Requirement: Admin token is requested and kept in memory only

While no admin token is held, the screen SHALL show a password field labelled
`Token de administrador` and MUST NOT request the runs. The token MUST NOT be
written to `localStorage`, `sessionStorage`, cookies, IndexedDB, or the URL, and
MUST NOT appear in logs or error reports. After a page reload the token SHALL be
gone and the screen SHALL ask for it again.

#### Scenario: Screen opened without a token

- **WHEN** a user opens `/sincronizacao` for the first time in the tab
- **THEN** the token field is shown and no request to `api/v1/sync/runs` is made

#### Scenario: Token is not persisted

- **WHEN** the administrator submits a token
- **THEN** `localStorage`, `sessionStorage`, `document.cookie`, and the URL do not contain it

#### Scenario: Token is lost on reload

- **GIVEN** the administrator submitted a token and the runs are shown
- **WHEN** the page is reloaded
- **THEN** the token field is shown again

#### Scenario: Token is not logged

- **WHEN** the administrator submits a token and the request is rejected with `401`
- **THEN** no console output or reported error contains the token

### Requirement: Runs are listed with the admin token

After a token is submitted, the web app SHALL request `GET /api/v1/sync/runs`
relative to the API base URL with `Authorization: Bearer <token>` and without a
`limit` parameter, and SHALL show one table row per run in the order received
(newest first). The token SHALL NOT be sent to `GET /api/v1/sync/status`.

#### Scenario: Request carries the bearer token

- **WHEN** the administrator submits the token `abc123`
- **THEN** the runs request carries `Authorization: Bearer abc123`

### Requirement: Runs table columns

The table SHALL have the columns `Início`, `Tipo`, `Resultado`, and `Detalhe`.

- `Início`: `startedAt` as `DD/MM/AAAA HH:mm` in the viewer's local time zone.
- `Tipo`: `Automática` for `AUTOMATIC`; `Pedida por alguém` for `MANUAL`.
- `Detalhe`: `<recordsRead> lidos · <recordsChanged> alterados`, followed by
  `errorDetail` on a new line when it is not `null`. `errorDetail` SHALL be shown
  as plain text only (markup is never interpreted) and truncated to 200
  characters, with `…` appended when it was cut.

#### Scenario: Automatic successful run

- **GIVEN** the viewer's time zone is `America/Maceio`
- **WHEN** a run is `{ "kind": "AUTOMATIC", "startedAt": "2026-11-27T17:05:00Z", "result": "SUCCESS", "recordsRead": 120, "recordsChanged": 7, "errorDetail": null }`
- **THEN** its row shows `27/11/2026 14:05`, `Automática`, `OK`, and `120 lidos · 7 alterados`

#### Scenario: Manual run with error detail

- **WHEN** a run has `kind` `MANUAL`, `result` `FAILED`, `recordsRead` 0, `recordsChanged` 0, and `errorDetail` `ERP timeout`
- **THEN** its row shows `Pedida por alguém` and the detail `0 lidos · 0 alterados` followed by `ERP timeout`

#### Scenario: Error detail is plain text

- **WHEN** a run has `errorDetail` `<img src=x onerror=alert(1)> falhou`
- **THEN** the row shows that exact text and no image element is created

#### Scenario: Long error detail is truncated

- **WHEN** a run has an `errorDetail` of 500 characters
- **THEN** the row shows its first 200 characters followed by `…`

### Requirement: Result labels

The `Resultado` column SHALL show:

- `SUCCESS` → `OK`
- `PARTIAL` → `Parcial`
- `FAILED` → `Falhou · vai tentar de novo`
- `RATE_LIMITED` → `Limite de consultas ao ERP atingido`
- `null` → `Em andamento`

The `RATE_LIMITED` label MUST NOT state or imply a specific waiting time.

#### Scenario: Rate-limited run

- **WHEN** a run has `result` `RATE_LIMITED`
- **THEN** its row shows `Limite de consultas ao ERP atingido` and no duration such as seconds or minutes

#### Scenario: Run in progress

- **WHEN** a run has `result` `null` and `finishedAt` `null`
- **THEN** its row shows `Em andamento`

#### Scenario: Partial run

- **WHEN** a run has `result` `PARTIAL`
- **THEN** its row shows `Parcial`

### Requirement: Runs refresh while a run is in progress

While the list contains a run whose `result` is `null`, the screen SHALL request
the runs again every 10 seconds. When no run is in progress, the screen MUST NOT
refresh the list on its own.

#### Scenario: A run in progress refreshes the list

- **GIVEN** the list contains a run with `result` `null`
- **WHEN** 10 seconds pass
- **THEN** the runs are requested again

#### Scenario: No run in progress means no refresh

- **GIVEN** every run in the list has a `result`
- **WHEN** 10 seconds pass
- **THEN** the runs are not requested again

### Requirement: Loading state

While the runs are being requested, the screen SHALL show `Carregando execuções…`.

#### Scenario: Runs are still loading

- **WHEN** the runs request has not answered yet
- **THEN** the screen shows `Carregando execuções…`

### Requirement: Empty and failure states

The screen SHALL show `Nenhuma execução registrada.` for an empty list. On `401`
it SHALL discard the token, show the token field again, and show
`Token recusado. Informe o token de administrador novamente.` On any other
failure, including a response that does not match the contract, it SHALL show
`Não foi possível carregar as execuções.` with a `Tentar novamente` button that
repeats the request with the same token.

#### Scenario: No runs yet

- **WHEN** the runs endpoint answers `[]`
- **THEN** the screen shows `Nenhuma execução registrada.`

#### Scenario: Token rejected

- **WHEN** the runs endpoint answers `401`
- **THEN** the token is discarded, the token field is shown again, and the rejection message is shown

#### Scenario: Server error and retry

- **GIVEN** the runs endpoint answers `500`
- **WHEN** the administrator presses `Tentar novamente` and the endpoint now answers with runs
- **THEN** the table is shown

#### Scenario: Unknown result value

- **WHEN** a run has `result` `"CANCELLED"`
- **THEN** the screen shows `Não foi possível carregar as execuções.`
