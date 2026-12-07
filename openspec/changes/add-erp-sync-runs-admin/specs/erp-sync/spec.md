## Purpose

Tells every user of the web app how fresh the ERP data is and whether the ERP is
reachable, and gives administrators visibility into synchronization runs.

## ADDED Requirements

### Requirement: Administrator sync screen

The web app SHALL provide a screen titled `Sincronização com o ERP` at
`/sincronizacao`, inside the signed-in area and listed in the administrator
menu. Only a signed-in `ADMIN` SHALL see it; any other role SHALL see
`Você não tem acesso a esta página`, and a visitor without a session SHALL be
taken to the sign-in screen.

#### Scenario: Administrator opens the screen

- **GIVEN** an `ADMIN` is signed in
- **WHEN** they open `/sincronizacao`
- **THEN** the screen shows a level-1 heading `Sincronização com o ERP`

#### Scenario: Another role opens the screen

- **GIVEN** a `SELLER` is signed in
- **WHEN** they open `/sincronizacao`
- **THEN** the screen shows `Você não tem acesso a esta página` and no request to `api/v1/sync/runs` is made

### Requirement: Runs are requested with the session

The screen SHALL request the runs as soon as it opens, authenticated only by the
session cookie of the signed-in administrator. It MUST NOT ask for an admin
token and MUST NOT send an `Authorization` header.

#### Scenario: No token is asked for

- **GIVEN** an `ADMIN` is signed in
- **WHEN** they open `/sincronizacao`
- **THEN** no `Token de administrador` field is shown and the runs are requested without an `Authorization` header

### Requirement: Runs are listed in the order received

The web app SHALL request `GET /api/v1/sync/runs` relative to the API base URL
without a `limit` parameter, and SHALL show one table row per run in the order
received (newest first).

#### Scenario: Runs are shown newest first

- **WHEN** the runs endpoint answers with two runs
- **THEN** the table shows one row per run in the order received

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
the web app SHALL check the session again and take a visitor whose session has
ended to the sign-in screen. On any other failure, including a response that does
not match the contract, it SHALL show `Não foi possível carregar as execuções.`
with a `Tentar novamente` button that repeats the request.

#### Scenario: No runs yet

- **WHEN** the runs endpoint answers `[]`
- **THEN** the screen shows `Nenhuma execução registrada.`

#### Scenario: Session ended

- **GIVEN** an `ADMIN` opened `/sincronizacao`
- **WHEN** the runs endpoint answers `401` and the session check also answers `401`
- **THEN** the sign-in screen is shown

#### Scenario: Server error and retry

- **GIVEN** the runs endpoint answers `500`
- **WHEN** the administrator presses `Tentar novamente` and the endpoint now answers with runs
- **THEN** the table is shown

#### Scenario: Unknown result value

- **WHEN** a run has `result` `"CANCELLED"`
- **THEN** the screen shows `Não foi possível carregar as execuções.`
