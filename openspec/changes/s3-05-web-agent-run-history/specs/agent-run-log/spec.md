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
list the entry. Any role other than `ADMIN` that opens the address SHALL see the
portal's existing no-access page, unchanged, with "Você não tem acesso a esta
página", and a visitor without a session SHALL be taken to the sign-in screen.
In both cases no request to `api/v1/triage/runs` SHALL be sent.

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
- **THEN** no menu lists "Execuções do agente", each sees the existing no-access page with "Você não tem acesso a esta página", and no request to `api/v1/triage/runs` is sent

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

### Requirement: Indicators above the history

Above the history, the screen SHALL show two indicators side by side, in one
framed block split by a thin rule, without icons, built only from the response:

1. "Custo médio por documento", the wider of the two: the value of
   `averageCostPerDocumentMicrocents` in US dollars under the money rule, with
   the note "Estimativa. Considera todas as execuções com custo calculado, não
   só as exibidas."; when it is `null`, the value "—" with the note "Sem custo
   calculado". A `null` average MUST NOT be shown as `US$ 0,00`.
2. "Execuções concluídas": "{completed} de {total}", where `total` is the number
   of runs received and `completed` is how many of them have the result
   `success`, with the note "Das execuções exibidas abaixo.". With no run it
   SHALL read "0 de 0". It SHALL be counted from the runs received only, which
   are at most the 50 most recent.

The two indicators SHALL NOT depend on each other. On a narrow screen they SHALL
be stacked, the cost first, split by a horizontal rule.

#### Scenario: Average with a cost

- **WHEN** the response has `averageCostPerDocumentMicrocents` `1785000` and one run
- **THEN** "Custo médio por documento" shows "US$ 0,01785" and "Estimativa. Considera todas as execuções com custo calculado, não só as exibidas."

#### Scenario: Average of zero

- **WHEN** the response has `averageCostPerDocumentMicrocents` `0` and one run
- **THEN** "Custo médio por documento" shows "US$ 0,00"

#### Scenario: No cost calculated

- **WHEN** the response has `averageCostPerDocumentMicrocents` `null` and two runs, both with `estimatedCostMicrocents` `null`
- **THEN** "Custo médio por documento" shows "—" and "Sem custo calculado", and no "US$ 0,00" appears in it

#### Scenario: Some runs completed

- **WHEN** the response lists eight runs, two of them with `result` `success`
- **THEN** "Execuções concluídas" shows "2 de 8" and "Das execuções exibidas abaixo."

#### Scenario: No run completed

- **WHEN** the response lists three runs, none with `result` `success`
- **THEN** "Execuções concluídas" shows "0 de 3"

#### Scenario: Every run completed

- **WHEN** the response lists three runs, all with `result` `success`
- **THEN** "Execuções concluídas" shows "3 de 3"

#### Scenario: Fifty runs received

- **WHEN** the response lists 50 runs, 47 of them with `result` `success`
- **THEN** "Execuções concluídas" shows "47 de 50"

#### Scenario: Empty history

- **WHEN** the response is `{ "averageCostPerDocumentMicrocents": null, "runs": [] }`
- **THEN** "Custo médio por documento" shows "—" and "Sem custo calculado", and "Execuções concluídas" shows "0 de 0"

#### Scenario: The indicators are independent

- **WHEN** the response has `averageCostPerDocumentMicrocents` `1785000` and three runs, none with `result` `success`
- **THEN** "Custo médio por documento" shows "US$ 0,01785" and "Execuções concluídas" shows "0 de 3"

#### Scenario: Narrow screen

- **WHEN** an `ADMIN` opens the screen with runs in a window 390 px wide
- **THEN** "Execuções concluídas" is below "Custo médio por documento", both as wide as the block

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
- a cost of `null` in the history SHALL be shown as `—`.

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
- **THEN** the first run shows "US$ 0,00" as its cost and the second shows "—"

### Requirement: Run history table

Below the indicators, the screen SHALL show a framed section headed "Histórico
de execuções" with a table named "Execuções do agente de triagem" that has one
row per run, in the order received (newest first), and exactly these eight
columns in this order:

1. "Data e hora": the date of `startedAt` as `DD/MM/AAAA` and, below it in the
   same cell, the time as `HH:mm`, both in the viewer's time zone.
2. "Resultado": the result label alone.
3. "Documento": "Pedido" for `order`, "Contrato" for `contract`, "Outro
   documento" for `other`, and "—" for `null`.
4. "Custo estimado": the cost under the money rule, on one line.
5. "Duração": below 1,000 ms, "N ms"; otherwise the duration rounded to the
   nearest second, halves up, as "N s", "N min", or "N min N s". A negative
   duration SHALL be shown as "0 ms".
6. "Tokens": "N entrada" and, below it in the same cell, "N saída", with `.`
   between thousands.
7. "Ferramentas chamadas": each name on its own line, in call order, repeats
   kept, or "Nenhuma" for an empty list.
8. "Ferramentas recusadas": each name on its own line, between straight double
   quotes, or "Nenhuma" for an empty list.

Every header and value SHALL be centered horizontally and vertically in its
cell, "—" included. Every column except the first SHALL be separated from the
previous one by a thin vertical rule, in the header and in every row, and no
text SHALL touch a rule.

On the right of the section heading, the screen SHALL say how many runs are
listed: "0 execuções registradas." for none, "1 execução registrada." for one,
"N execuções registradas." for 2 to 49, and "Mostrando as N execuções mais
recentes." for 50 or more.

#### Scenario: A successful run

- **GIVEN** the viewer's time zone is `America/Maceio`
- **WHEN** a run is `{ "startedAt": "2026-12-08T15:55:17.125Z", "documentType": "contract", "result": "success", "toolsCalled": ["find_customer"], "toolsRefused": ["drop_all"], "durationMs": 34, "inputTokens": 3700, "outputTokens": 450, "estimatedCostMicrocents": 1785000 }`
- **THEN** its row shows "08/12/2026" above "12:55", "Concluída", "Contrato", "US$ 0,01785", "34 ms", "3.700 entrada" above "450 saída", "find_customer", and "\"drop_all\""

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
- **THEN** its called tools show "find_customer", "list_receivables", and "find_customer", each on its own line, in this order

#### Scenario: Count of listed runs

- **WHEN** the response lists 0, 1, 12, and 50 runs
- **THEN** the section says "0 execuções registradas.", "1 execução registrada.", "12 execuções registradas.", and "Mostrando as 50 execuções mais recentes."

### Requirement: Result labels and tone

The result SHALL be shown as a label alone, with no status dot and no icon:

| `result`          | Label                         | Tone      |
| ----------------- | ----------------------------- | --------- |
| `success`         | "Concluída"                   | `neutral` |
| `unreadable_pdf`  | "PDF ilegível"                | `warning` |
| `timeout`         | "Tempo esgotado"              | `warning` |
| `turns_exhausted` | "Limite de rodadas atingido"  | `warning` |
| `invalid_answer`  | "Resposta inválida do modelo" | `danger`  |
| `provider_error`  | "Falha do provedor do modelo" | `danger`  |
| `internal_error`  | "Erro interno"                | `danger`  |

A `neutral` label SHALL be shown in the regular weight and text color; a
`warning` or `danger` label SHALL be bold and in the color of its tone. The tone
SHALL be exposed on the label as the attribute `data-tone` with the value
`neutral`, `warning`, or `danger`. The words SHALL carry the meaning, so the
color is never the only difference.

#### Scenario: Every result has its label and tone

- **WHEN** the response has one run of each of the seven results
- **THEN** the rows show the seven labels of the table above, one each, each marked with the tone of its line

#### Scenario: No status marker besides the words

- **WHEN** the runs are shown
- **THEN** no result cell has a dot or an icon, only the label

### Requirement: History adapts to the available width

The history SHALL use the same content on every width. When its area is wide
enough for the eight columns side by side, it SHALL be the table above; this
SHALL hold in a 1280 px wide window with the menu expanded, also when the work
area has a scrollbar 17 px wide that takes room from the page. Otherwise each run
SHALL be a card: a first line with the result label on the left and the date and
time ("08/12/2026 13:42") on the right, then six lines of a name and a value, in
this order: "Documento", "Custo estimado", "Duração", "Tokens", "Ferramentas
chamadas", and "Ferramentas recusadas". In a card, the tokens SHALL read on one
line, "3.700 entrada · 450 saída", wrapping when needed; the values SHALL start
at the same distance from the left in every card, and the names SHALL be larger
than the values. At no width from 320 px up SHALL the page or the history scroll
sideways or cut text.

#### Scenario: Wide window

- **WHEN** an `ADMIN` opens the screen with runs in a window 1280 px wide, with the menu expanded
- **THEN** the runs are shown as a table with its eight column headers visible

#### Scenario: Wide window with a classic scrollbar

- **GIVEN** the work area shows a scrollbar 17 px wide that takes room from the page
- **WHEN** an `ADMIN` opens the screen with runs in a window 1280 by 800 px, with the menu expanded, in the light and in the dark theme
- **THEN** the runs are shown as a table with its eight column headers visible side by side, and neither the page nor the history scrolls sideways

#### Scenario: Narrow window

- **WHEN** an `ADMIN` opens the screen with the run of "A successful run" in a window 390 px wide
- **THEN** the run is a card that starts with "Concluída" and "08/12/2026 12:55", followed by "Documento" "Contrato", "Custo estimado" "US$ 0,01785", "Duração" "34 ms", "Tokens" "3.700 entrada · 450 saída", "Ferramentas chamadas" "find_customer", and "Ferramentas recusadas" "\"drop_all\"", in this order

#### Scenario: Nothing scrolls sideways

- **WHEN** an `ADMIN` opens the screen with runs, including a refused name of 64 characters without spaces, in windows 1280, 1024, and 390 px wide, in the light and in the dark theme
- **THEN** neither the page nor the history is wider than its visible area

### Requirement: Tool names are plain text

Tool names, called or refused, SHALL be shown only as text: markup in a name MUST
NOT be interpreted and a name MUST NOT become a link. A refused name that is an
empty text SHALL be shown as `""`, so that the refusal stays visible. A refused
name SHALL wrap inside its own cell when it is longer than the cell. A called
name SHALL NOT be broken inside the name while it fits its cell; a longer one
SHALL wrap inside its cell rather than be cut or widen the history.

#### Scenario: Markup in a refused name

- **WHEN** a run has `toolsRefused` `["<img src=x onerror=alert(1)>"]`
- **THEN** the run shows the text `"<img src=x onerror=alert(1)>"` and no image element is created

#### Scenario: Address in a refused name

- **WHEN** a run has `toolsRefused` `["javascript:alert(1)"]`
- **THEN** the run shows that text and no link

#### Scenario: Empty refused name

- **WHEN** a run has `toolsRefused` `["", "drop_all"]`
- **THEN** the refused tools show `""` and `"drop_all"` on separate lines

### Requirement: Only responses that match the contract are shown

The response SHALL be validated before anything of it is shown. It SHALL be
refused when a field is missing or has the wrong type, when `result` or
`documentType` has a value not listed in the contract, when `startedAt` has no
`Z` or numeric time-zone offset, when a cost, a token count, or the average is
not a whole number of zero or more, when `durationMs` is not a whole number, or
when a refused name has more than 64 characters. A refused response SHALL be
shown as the load failure, and none of its content SHALL be rendered, neither in
the indicators nor in the history.

#### Scenario: Unknown result

- **WHEN** a run has `result` `"cancelled"`
- **THEN** the screen shows the load failure, no indicator, and no run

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

While the runs are requested, the screen SHALL show the indicator block, each
cell with its label and placeholders instead of its value and note, and the
history section with placeholder rows, and the section heading SHALL announce
"Carregando execuções…" as a status; no indicator value, count, or run SHALL be
shown.

When the request fails, the screen SHALL show no indicator block, and the
history section SHALL show its heading without a count and, centered in its
body, "Não foi possível carregar as execuções.", a reason chosen only from the
kind of failure (server text is never displayed), and a "Tentar novamente"
button that repeats the request; a `400` SHALL show the failure without the
button. A failed request SHALL NOT be repeated on its own.

When the history is empty, the indicators SHALL read as in "Empty history", the
section heading SHALL say "0 execuções registradas.", and the section body SHALL
show "Nenhuma execução registrada." and, below it, "As execuções aparecem aqui
assim que o agente ler um documento.", with no table.

On `401` the web app SHALL check the session again, show no run, and take a
visitor whose session has ended to the sign-in screen. On `403` the screen SHALL
show "Você não tem acesso a esta página" without indicators, history, count, or
"Tentar novamente", and the web app SHALL check the session again.

#### Scenario: Still loading

- **WHEN** the runs request has not answered yet
- **THEN** "Carregando execuções…" is announced as a status, the indicator cells show their labels "Custo médio por documento" and "Execuções concluídas" over placeholders, placeholder rows are shown, and no indicator value, count, or run is shown

#### Scenario: Server error and retry

- **GIVEN** the runs endpoint answers `500` with a body that contains an internal message
- **WHEN** the administrator presses "Tentar novamente" and the endpoint now answers with runs
- **THEN** the failure showed "Não foi possível carregar as execuções." without the internal message and without indicators or a count, the request was sent once before the button was pressed, and the indicators and the runs replace the failure

#### Scenario: Refused request

- **WHEN** the runs endpoint answers `400`
- **THEN** the screen shows "Não foi possível carregar as execuções." without "Tentar novamente"

#### Scenario: Session ended

- **WHEN** the runs endpoint answers `401` and the session check also answers `401`
- **THEN** the sign-in screen is shown and no run was rendered

#### Scenario: Access refused by the server

- **WHEN** the runs endpoint answers `403`
- **THEN** the screen shows "Você não tem acesso a esta página", no indicator, no history section, and no "Tentar novamente", and the session is checked again

#### Scenario: Empty history state

- **WHEN** the response has no run
- **THEN** the section says "0 execuções registradas." and shows "Nenhuma execução registrada." and "As execuções aparecem aqui assim que o agente ler um documento.", and no table

### Requirement: Accessible history

Each indicator SHALL be exposed as a term and its descriptions. The history SHALL
be exposed as a table with its name and its eight column headers on every width,
and every value SHALL be associated with its row; when runs are cards, each value
SHALL keep its column name visible next to it. The loading message SHALL be
announced as a status and the failure as an alert, and the state that replaces
the loading state SHALL receive the focus without scrolling the page. The
"Tentar novamente" button SHALL be at least 44 px high and show a visible focus
indicator. Text SHALL have a contrast of at least 4.5:1 with its background, or
3:1 for large text, in the light and in the dark theme. The screen SHALL have no
automatically detectable accessibility violation.

#### Scenario: Table semantics

- **WHEN** the runs are shown
- **THEN** a table named "Execuções do agente de triagem" exposes the column headers "Data e hora", "Resultado", "Documento", "Custo estimado", "Duração", "Tokens", "Ferramentas chamadas", and "Ferramentas recusadas", in this order

#### Scenario: Cards keep the table semantics

- **WHEN** the runs are shown in a window 390 px wide
- **THEN** the same table and column headers are exposed, and every value in a card has its column name beside it

#### Scenario: Failure is announced

- **WHEN** the runs request fails
- **THEN** the failure is exposed as an alert and the "Tentar novamente" button is named and at least 44 px high

#### Scenario: Result colors keep their contrast

- **WHEN** the runs of every result are shown, in the light and in the dark theme
- **THEN** every `warning` and `danger` label has a contrast of at least 4.5:1 with its background

#### Scenario: Automatic accessibility check

- **WHEN** an `ADMIN` opens `/execucoes-do-agente` with runs, with an empty history, and with a failure, in windows 1280, 1024, and 390 px wide, in the light and in the dark theme
- **THEN** the automatic accessibility check reports no violation
