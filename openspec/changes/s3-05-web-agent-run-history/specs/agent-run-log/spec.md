## Purpose

Lets an administrator see every recorded run of the document triage agent, how
it ended, what it used, and what a document costs on average, without exposing
anything read from a document.

## ADDED Requirements

### Requirement: Administrator access to the agent run history

The web app SHALL provide the screen "Execuções do agente" at
`/execucoes-do-agente`, inside the signed-in area. The `ADMIN` menu SHALL list,
in this order, "Usuários", "Carga do histórico", "Sincronização com o ERP", and
"Execuções do agente", followed by "Sair"; the `ADMIN` destination after sign-in
SHALL stay "Usuários". The menus of `SELLER`, `MANAGER`, and `FINANCE` SHALL NOT
list the entry. Any role other than `ADMIN` that opens the address SHALL see
"Você não tem acesso a esta página", and a visitor without a session SHALL be
taken to the sign-in screen. In both cases no request to `api/v1/triage/runs`
SHALL be sent.

#### Scenario: Administrator opens the screen from the menu

- **GIVEN** an `ADMIN` is signed in
- **WHEN** they choose "Execuções do agente" in the menu
- **THEN** the address is `/execucoes-do-agente` and the screen shows the level-1 heading "Execuções do agente" and the subtitle "Veja o que o agente de triagem fez em cada documento e quanto custou."

#### Scenario: Administrator menu order

- **WHEN** an `ADMIN` is signed in
- **THEN** the menu lists "Usuários", "Carga do histórico", "Sincronização com o ERP", "Execuções do agente", then "Sair"

#### Scenario: Other roles neither see nor open the screen

- **GIVEN** a `SELLER`, a `MANAGER`, and a `FINANCE` user, each signed in
- **WHEN** each looks at the menu and then opens `/execucoes-do-agente` by its address
- **THEN** no menu lists "Execuções do agente", each sees "Você não tem acesso a esta página", and no request to `api/v1/triage/runs` is sent

#### Scenario: No session

- **WHEN** a visitor without a session opens `/execucoes-do-agente`
- **THEN** the sign-in screen is shown and no request to `api/v1/triage/runs` is sent

### Requirement: Runs are requested once with the session

When the screen opens, the web app SHALL request `GET api/v1/triage/runs`,
relative to the API base URL, authenticated only by the session cookie: without
an `Authorization` header and without a `limit` parameter. The screen SHALL NOT
request the runs again on its own while it stays open.

#### Scenario: One request without limit

- **WHEN** an `ADMIN` opens `/execucoes-do-agente`
- **THEN** exactly one request to `api/v1/triage/runs` is sent, with no query string and no `Authorization` header

#### Scenario: No automatic refresh

- **GIVEN** the runs are shown
- **WHEN** 60 seconds pass
- **THEN** no new request to `api/v1/triage/runs` is sent

### Requirement: Average cost per document at the top

Above the history, the screen SHALL show one indicator labelled "Custo médio por
documento", built only from the response:

- when `averageCostPerDocumentMicrocents` is a number: the value in US dollars
  under the money rule, with the detail "Estimativa em dólares americanos, sobre
  todas as execuções com custo calculado.";
- when it is `null` and at least one run is listed: the value "Sem custo
  calculado", with the detail "Os preços do modelo não estavam configurados nas
  execuções registradas."; it MUST NOT show `US$ 0,00`;
- when it is `null` and no run is listed: the value "—", with the detail
  "Nenhuma execução registrada".

#### Scenario: Average with a cost

- **WHEN** the response has `averageCostPerDocumentMicrocents` `1785000` and one run
- **THEN** the indicator shows "US$ 0,01785" and "Estimativa em dólares americanos, sobre todas as execuções com custo calculado."

#### Scenario: Average of zero

- **WHEN** the response has `averageCostPerDocumentMicrocents` `0` and one run
- **THEN** the indicator shows "US$ 0,00"

#### Scenario: No cost calculated

- **WHEN** the response has `averageCostPerDocumentMicrocents` `null` and two runs, both with `estimatedCostMicrocents` `null`
- **THEN** the indicator shows "Sem custo calculado" and "Os preços do modelo não estavam configurados nas execuções registradas.", and no "US$ 0,00" appears in it

#### Scenario: Empty history

- **WHEN** the response is `{ "averageCostPerDocumentMicrocents": null, "runs": [] }`
- **THEN** the indicator shows "—" and "Nenhuma execução registrada"

### Requirement: Money in US dollars

Every cost SHALL be converted from millionths of a US cent to US dollars exactly
(one dollar is 100,000,000 millionths of a cent), with no rounding other than the
one stated here, and shown as `US$ ` followed by the amount with a decimal comma
and `.` between thousands:

- `0` SHALL be shown as `US$ 0,00`;
- an amount of at least one dollar SHALL be rounded to the cent, halves up, with
  two decimal places;
- an amount above zero and below one dollar SHALL be rounded to four significant
  digits, halves up, with at least two and at most eight decimal places, and with
  zeros after the second decimal place removed; when that rounding reaches one
  dollar, the amount SHALL be shown as `US$ 1,00`;
- a cost of `null` in the table SHALL be shown as `—`.

#### Scenario: Amounts below one dollar

- **WHEN** costs of `1785000`, `1785001`, `12345`, `1`, `1000000`, and `50000000` millionths of a cent are shown
- **THEN** they read "US$ 0,01785", "US$ 0,01785", "US$ 0,0001235", "US$ 0,00000001", "US$ 0,01", and "US$ 0,50"

#### Scenario: Amounts of one dollar or more

- **WHEN** costs of `123456789`, `199999999`, and `150000000000` millionths of a cent are shown
- **THEN** they read "US$ 1,23", "US$ 2,00", and "US$ 1.500,00"

#### Scenario: Rounding that reaches one dollar

- **WHEN** a cost of `99999999` millionths of a cent is shown
- **THEN** it reads "US$ 1,00"

#### Scenario: Zero and no cost

- **WHEN** one run has `estimatedCostMicrocents` `0` and another has `null`
- **THEN** the first row shows "US$ 0,00" and the second shows "—"

### Requirement: Run history table

Below the indicator, the screen SHALL show a section headed "Histórico de
execuções" with a table named "Execuções do agente de triagem" that has one row
per run, in the order received (newest first), and these columns in this order:

1. "Data e hora": `startedAt` as `DD/MM/AAAA HH:mm` in the viewer's time zone.
2. "Resultado": the result label.
3. "Documento": "Pedido" for `order`, "Contrato" for `contract`, "Outro
   documento" for `other`, and "—" for `null`.
4. "Custo estimado": the cost under the money rule.
5. "Duração": below 1,000 ms, "N ms"; otherwise the duration rounded to the
   nearest second, halves up, as "N s", "N min", or "N min N s". A negative
   duration SHALL be shown as "0 ms".
6. "Tokens": "N entrada · N saída", with `.` between thousands.
7. "Ferramentas chamadas": the names in call order, repeats kept, separated by
   ", ", or "Nenhuma" for an empty list.
8. "Ferramentas recusadas": each name on its own line, between straight double
   quotes, or "Nenhuma" for an empty list.

Under the section heading, the screen SHALL say how many runs are listed:
"1 execução registrada.", "N execuções registradas." for 2 to 49 runs, and
"Mostrando as N execuções mais recentes." for 50 or more.

#### Scenario: A successful run

- **GIVEN** the viewer's time zone is `America/Maceio`
- **WHEN** a run is `{ "startedAt": "2026-12-08T15:55:17.125Z", "documentType": "contract", "result": "success", "toolsCalled": ["find_customer"], "toolsRefused": ["drop_all"], "durationMs": 34, "inputTokens": 3700, "outputTokens": 450, "estimatedCostMicrocents": 1785000 }`
- **THEN** its row shows "08/12/2026 12:55", "Concluída", "Contrato", "US$ 0,01785", "34 ms", "3.700 entrada · 450 saída", "find_customer", and "\"drop_all\""

#### Scenario: A failed run without a document type

- **WHEN** a run has `documentType` `null`, `result` `timeout`, `durationMs` `60000`, no tools, and `estimatedCostMicrocents` `null`
- **THEN** its row shows "—" as document, "Tempo esgotado", "1 min", "Nenhuma" for both tool columns, and "—" as cost

#### Scenario: Newest first, as received

- **WHEN** the response lists three runs
- **THEN** the table shows three rows in the order received

#### Scenario: Durations

- **WHEN** runs last `999`, `1500`, `59499`, `60000`, `75000`, and `-5` ms
- **THEN** they show "999 ms", "2 s", "59 s", "1 min", "1 min 15 s", and "0 ms"

#### Scenario: Repeated tool calls

- **WHEN** a run has `toolsCalled` `["find_customer", "list_receivables", "find_customer"]`
- **THEN** its row shows "find_customer, list_receivables, find_customer"

#### Scenario: Count of listed runs

- **WHEN** the response lists 1, 12, and 50 runs
- **THEN** the screen says "1 execução registrada.", "12 execuções registradas.", and "Mostrando as 50 execuções mais recentes."

### Requirement: Result labels

The "Resultado" column SHALL show:

- `success` → "Concluída"
- `unreadable_pdf` → "PDF ilegível"
- `timeout` → "Tempo esgotado"
- `invalid_answer` → "Resposta inválida do modelo"
- `turns_exhausted` → "Limite de rodadas atingido"
- `provider_error` → "Falha do provedor do modelo"
- `internal_error` → "Erro interno"

#### Scenario: Every result has its label

- **WHEN** the response has one run of each of the seven results
- **THEN** the rows show the seven labels above, one each

### Requirement: Tool names are plain text

Tool names, called or refused, SHALL be shown only as text: markup in a name MUST
NOT be interpreted and a name MUST NOT become a link. A refused name that is an
empty text SHALL be shown as `""`, so that the refusal stays visible. A long name
SHALL wrap inside its cell instead of widening the table.

#### Scenario: Markup in a refused name

- **WHEN** a run has `toolsRefused` `["<img src=x onerror=alert(1)>"]`
- **THEN** the row shows the text `"<img src=x onerror=alert(1)>"` and no image element is created

#### Scenario: Address in a refused name

- **WHEN** a run has `toolsRefused` `["javascript:alert(1)"]`
- **THEN** the row shows that text and no link

#### Scenario: Empty refused name

- **WHEN** a run has `toolsRefused` `["", "drop_all"]`
- **THEN** the refused column shows `""` and `"drop_all"` on separate lines

### Requirement: Only responses that match the contract are shown

The response SHALL be validated before anything of it is shown. It SHALL be
refused when a field is missing or has the wrong type, when `result` or
`documentType` has a value not listed in the contract, when `startedAt` has no
`Z` or numeric time-zone offset, when a cost, a token count, or the average is
not a whole number of zero or more, when `durationMs` is not a whole number, or
when a refused name has more than 64 characters. A refused response SHALL be
shown as the load failure, and none of its content SHALL be rendered, neither in
the indicator nor in the table.

#### Scenario: Unknown result

- **WHEN** a run has `result` `"cancelled"`
- **THEN** the screen shows the load failure and no indicator value or row

#### Scenario: Fractional cost

- **WHEN** a run has `estimatedCostMicrocents` `1.5`
- **THEN** the screen shows the load failure

#### Scenario: Date without offset

- **WHEN** a run has `startedAt` `"2026-12-08T15:55:17"`
- **THEN** the screen shows the load failure

#### Scenario: Refused name too long

- **WHEN** a run has a refused name of 65 characters
- **THEN** the screen shows the load failure

### Requirement: Loading, failure, and session states

While the runs are requested, the screen SHALL announce "Carregando
execuções…" and show no indicator value and no row. When the request fails, the
screen SHALL show "Não foi possível carregar as execuções.", a reason chosen only
from the kind of failure (server text is never displayed), and a "Tentar
novamente" button that repeats the request; a `400` SHALL show the failure
without the button. A failed request SHALL NOT be repeated on its own. On `401`
the web app SHALL check the session again, show no run, and take a visitor whose
session has ended to the sign-in screen. On `403` the screen SHALL show "Você não
tem acesso a esta página" without any run or indicator value and without "Tentar
novamente", and the web app SHALL check the session again.

#### Scenario: Still loading

- **WHEN** the runs request has not answered yet
- **THEN** "Carregando execuções…" is announced and no indicator value or row is shown

#### Scenario: Server error and retry

- **GIVEN** the runs endpoint answers `500` with a body that contains an internal message
- **WHEN** the administrator presses "Tentar novamente" and the endpoint now answers with runs
- **THEN** the failure showed "Não foi possível carregar as execuções." without the internal message, the request was sent once before the button was pressed, and the runs replace the failure

#### Scenario: Session ended

- **WHEN** the runs endpoint answers `401` and the session check also answers `401`
- **THEN** the sign-in screen is shown and no run was rendered

#### Scenario: Access refused by the server

- **WHEN** the runs endpoint answers `403`
- **THEN** the screen shows "Você não tem acesso a esta página", no indicator value, no row, and no "Tentar novamente", and the session is checked again

#### Scenario: Empty history

- **WHEN** the response has no run
- **THEN** the section shows "Nenhuma execução do agente registrada." and no table

### Requirement: Accessible history

The indicator SHALL be exposed as a term and its description. The table SHALL be
exposed as a table with its name and its eight column headers, and every cell
SHALL be associated with its row; on a narrow screen each value SHALL keep its
column name visible next to it. The loading message SHALL be announced as a
status and the failure as an alert, and the state that replaces the loading
message SHALL receive the focus without scrolling the page. The screen SHALL have
no automatically detectable accessibility violation.

#### Scenario: Table semantics

- **WHEN** the runs are shown
- **THEN** a table named "Execuções do agente de triagem" exposes the column headers "Data e hora", "Resultado", "Documento", "Custo estimado", "Duração", "Tokens", "Ferramentas chamadas", and "Ferramentas recusadas", in this order

#### Scenario: Failure is announced

- **WHEN** the runs request fails
- **THEN** the failure is exposed as an alert and the "Tentar novamente" button is named

#### Scenario: Automatic accessibility check

- **WHEN** an `ADMIN` opens `/execucoes-do-agente` with runs, with an empty history, and with a failure, on a wide and on a narrow screen
- **THEN** the automatic accessibility check reports no violation
