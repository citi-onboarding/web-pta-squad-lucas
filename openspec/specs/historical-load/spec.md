# historical-load Specification

## Purpose

Lets an administrator check, on the web, what the latest run of the historical load did with each spreadsheet: how many rows were read, loaded, corrected, discarded and left pending, which corrections and problems were found by type, and the original row and reason of each problem.

## Requirements

### Requirement: Administrator access to the load report

The web app SHALL show the load report at `/carga`, the existing "Carga do histórico" entry of the `ADMIN` menu, with the level-1 heading "Carga do histórico". The menu entry, its position and the `ADMIN` destination after sign-in SHALL NOT change. Any role other than `ADMIN` that opens `/carga` SHALL see the portal's existing no-access page with "Você não tem acesso a esta página", and a visitor without a session SHALL be taken to the sign-in screen; in both cases no request to `api/v1/historical-load` SHALL be sent.

#### Scenario: Administrator opens the report from the menu

- **GIVEN** an `ADMIN` is signed in
- **WHEN** they choose "Carga do histórico" in the menu
- **THEN** the address is `/carga`, the heading "Carga do histórico" is shown and the "under construction" text is not

#### Scenario: Manager opens the address

- **GIVEN** a `MANAGER` is signed in
- **WHEN** they open `/carga` by its address
- **THEN** they see "Você não tem acesso a esta página" and no request to `api/v1/historical-load` is sent

#### Scenario: Other roles

- **GIVEN** a `SELLER` and a `FINANCE` user, each signed in
- **WHEN** each opens `/carga`
- **THEN** each sees the no-access page and no request to `api/v1/historical-load` is sent

#### Scenario: No session

- **WHEN** a visitor without a session opens `/carga`
- **THEN** the sign-in screen is shown and no request to `api/v1/historical-load` is sent

### Requirement: The report is requested once with the session

When the screen opens, the web app SHALL request `GET api/v1/historical-load/report`, relative to the API base URL, authenticated only by the session cookie, without an `Authorization` header. The screen SHALL NOT request the report again on its own while it stays open.

#### Scenario: One request

- **WHEN** an `ADMIN` opens `/carga`
- **THEN** exactly one request to `api/v1/historical-load/report` is sent, with no `Authorization` header

#### Scenario: No automatic refresh

- **GIVEN** the report is shown
- **WHEN** 60 seconds pass
- **THEN** no new request to `api/v1/historical-load/report` is sent

### Requirement: Latest run and load overview

Below the heading, the screen SHALL say "Última carga: DD/MM/AAAA às HH:mm" from the run's recording time in America/Recife, whatever the viewer's time zone. It SHALL then show the panel "Visão geral da carga", stating how many files were processed ("1 arquivo processado", "N arquivos processados"), with four totals over every file of the run: "Linhas lidas", "Linhas carregadas", "Linhas descartadas" and "Linhas pendentes", written with `.` between thousands. Under the totals it SHALL show a bar split in loaded, discarded and pending rows, each part proportional to its real count, the share of loaded rows over read rows as "N,NN% das linhas carregadas" with two decimals, and the total of loaded rows with at least one correction as "N linhas carregadas com correção" ("1 linha carregada com correção", "Nenhuma linha carregada com correção"). That total SHALL be the sum of each file's corrected rows, never the sum of the corrections by type, since one row can carry several corrections. When no row was read, the share SHALL NOT be shown and the bar SHALL be empty. At the end of the page the screen SHALL say "Reprocessar os mesmos arquivos não duplica os registros."

#### Scenario: Totals of the run

- **GIVEN** the report has Clientes (read 139, loaded 120, corrected 2, discarded 16, pending 3), Pedidos (15359, 15329, 777, 30, 0) and titulos.csv (8313, 8216, 364, 43, 54)
- **WHEN** the screen is shown
- **THEN** the overview says "3 arquivos processados", "Linhas lidas" 23.811, "Linhas carregadas" 23.665, "Linhas descartadas" 89, "Linhas pendentes" 57, "99,39% das linhas carregadas" and "1.143 linhas carregadas com correção"

#### Scenario: Corrected rows are not the sum of the corrections

- **GIVEN** a file with 777 corrected rows and the corrections `customer_resolved_by_name` 428 and `product_resolved_by_description` 361
- **WHEN** the overview is shown
- **THEN** it counts 777 corrected rows for that file, not 789

#### Scenario: The bar keeps the real proportions

- **GIVEN** 23.811 rows read, 23.665 loaded, 89 discarded and 57 pending
- **WHEN** the bar is shown
- **THEN** its loaded, discarded and pending parts take 23665/23811, 89/23811 and 57/23811 of its width

#### Scenario: No row read

- **GIVEN** a run whose files read 0 rows
- **WHEN** the overview is shown
- **THEN** every total is 0, no share is shown and the bar is empty

#### Scenario: Recording time

- **GIVEN** the run was recorded at `2026-12-09T21:05:00.000Z` and the viewer is in any time zone
- **WHEN** the screen is shown
- **THEN** it says "Última carga: 09/12/2026 às 18:05"

#### Scenario: Idempotence note

- **WHEN** the report is shown
- **THEN** the end of the page says "Reprocessar os mesmos arquivos não duplica os registros."

### Requirement: Source files and the selected file

The screen SHALL list the files of the run under "Arquivos de origem", in the order received, one row per file, each with its source name and original file name, and its loaded, discarded and pending counts. The source name SHALL be "Clientes" for `Clientes - Comercial.xlsx`, "Pedidos" for `Pedidos 2025-2026 - Comercial.xlsx` and "Títulos" for `titulos.csv`; any other file SHALL be named by its file name, shown once. Exactly one file SHALL be selected at a time: the first one when the screen opens. Choosing another row SHALL select it, mark it as the current one, and show its analysis; the selection SHALL NOT change the address.

#### Scenario: Three files

- **GIVEN** the report has `Clientes - Comercial.xlsx`, `Pedidos 2025-2026 - Comercial.xlsx` and `titulos.csv`
- **WHEN** the screen is shown
- **THEN** "Arquivos de origem" lists "Clientes", "Pedidos" and "Títulos" in that order, each with its file name, and "Clientes" is the current file

#### Scenario: Counts of a file row

- **GIVEN** `titulos.csv` loaded 8216, discarded 43 and pending 54
- **WHEN** its row is shown
- **THEN** it shows 8.216, 43 and 54

#### Scenario: Choosing a file

- **WHEN** the administrator chooses the row "Títulos"
- **THEN** "Títulos" becomes the only current file, the analysis shows titulos.csv, and the address stays `/carga`

#### Scenario: Unknown file name

- **GIVEN** a file `novos-clientes.csv`
- **WHEN** its row is shown
- **THEN** it is named `novos-clientes.csv`, once

### Requirement: Analysis of the selected file

Below the files, the screen SHALL show the panel "Análise do arquivo · <source name>" with the original file name, the four numbers of the selected file ("Lidas", "Carregadas", "Descartadas", "Pendentes"), then "Correções por tipo" and, below it, "Problemas por tipo". "Correções por tipo" SHALL say how many loaded rows carry a correction ("N linhas com correção", "1 linha com correção", "Nenhuma linha com correção") and list one line per correction type with its Portuguese label and count, in the order received, or "Nenhuma correção" when there is none. "Problemas por tipo" SHALL list one group per problem type and outcome, in the order received, each with its Portuguese label, its outcome ("Pendente", "Descartada" or "Vale o ERP") and its count, or "Nenhum problema registrado" when there is none. A group SHALL open and close on demand and list its records as a table of "Linha de origem" and "Identificador" (the key, "—" when there is none), in the order received, showing at most the first five, with "N de M registros"; when there are more than five, "Ver todos os registros" SHALL show every record and "Mostrar menos" SHALL go back to five. Each record SHALL be chosen as "Linha N" followed by its key when present. Choosing another file SHALL close the groups of the previous one. Wherever an outcome is shown, on the page or in the problem detail, it SHALL be plain text with no fill, border or rounded shape around it: "Pendente" in dark amber, "Descartada" in slate gray and "Vale o ERP" in the institutional navy, the word always carrying the meaning. A code without a known label SHALL be shown as the code itself, and an empty outcome SHALL show no outcome. The labels SHALL be:

| Code                                  | Label                                   |
| ------------------------------------- | --------------------------------------- |
| `customer_resolved_by_name`           | Cliente identificado pelo nome          |
| `product_resolved_by_description`     | Produto identificado pela descrição     |
| `status_reconciled_from_payment_date` | Status corrigido pela data de pagamento |
| `reconciled_with_reversal_entry`      | Título conciliado com o estorno         |
| `erp_override_credit_limit`           | Limite diferente do ERP (vale o ERP)    |
| `erp_override_status`                 | Situação diferente do ERP (vale o ERP)  |
| `erp_override_seller`                 | Vendedor diferente do ERP (vale o ERP)  |
| `discarded_duplicate_after_cleaning`  | Linha repetida                          |
| `discarded_noise_row`                 | Linha vazia ou de total                 |
| `discarded_reversal_offset_row`       | Lançamento de estorno conciliado        |
| `missing_customer_id`                 | Título sem cliente                      |
| `missing_customer_code`               | Cliente sem código                      |
| `missing_order_number`                | Sem número do pedido                    |
| `missing_title_number`                | Sem número do título                    |
| `invalid_order_number`                | Número do pedido inválido               |
| `invalid_order_date`                  | Data do pedido inválida                 |
| `invalid_issue_date`                  | Data de emissão inválida                |
| `invalid_due_date`                    | Data de vencimento inválida             |
| `invalid_amount`                      | Valor inválido                          |
| `invalid_unit_price`                  | Preço unitário inválido                 |
| `invalid_quantity`                    | Quantidade inválida                     |
| `invalid_installment`                 | Parcela inválida                        |
| `invalid_order_status`                | Status do pedido inválido               |
| `invalid_receivable_status`           | Status do título inválido               |
| `conflicting_duplicate_title`         | Título repetido com valores diferentes  |
| `conflicting_duplicate_order_item`    | Item repetido com valores diferentes    |
| `prospect_not_in_erp`                 | Prospect que não existe no ERP          |
| `customer_not_in_erp`                 | Cliente que não existe no ERP           |
| `customer_cnpj_ambiguous`             | CNPJ com mais de um cliente no ERP      |
| `customer_no_match`                   | Cliente não encontrado no ERP           |
| `customer_ambiguous_match`            | Cliente com mais de um candidato no ERP |
| `no_match`                            | Não encontrado no ERP                   |
| `ambiguous_match`                     | Mais de um candidato no ERP             |

#### Scenario: Analysis of a file

- **WHEN** the administrator chooses "Títulos"
- **THEN** the panel is titled "Análise do arquivo · Títulos", shows `titulos.csv` and "Lidas" 8.313, "Carregadas" 8.216, "Descartadas" 43 and "Pendentes" 54

#### Scenario: Corrections by type

- **GIVEN** `titulos.csv` has 364 corrected rows, `customer_resolved_by_name` 300 and `status_reconciled_from_payment_date` 64
- **WHEN** its analysis is shown
- **THEN** "Correções por tipo" says "364 linhas com correção" and lists "Cliente identificado pelo nome" 300 and "Status corrigido pela data de pagamento" 64

#### Scenario: Problems grouped by type

- **GIVEN** `titulos.csv` has a group `missing_customer_id` `PENDING` with 36 problems and a group `discarded_duplicate_after_cleaning` `DISCARDED` with 37
- **WHEN** its analysis is shown
- **THEN** "Problemas por tipo" lists "Título sem cliente" with "Pendente" and 36, and "Linha repetida" with "Descartada" and 37, each outcome as plain text with no pill around it

#### Scenario: ERP divergence

- **GIVEN** `Clientes - Comercial.xlsx` has a group `erp_override_credit_limit` `ERP_PREVAILED` with 2 problems
- **WHEN** its analysis is shown
- **THEN** the group shows "Limite diferente do ERP (vale o ERP)" with "Vale o ERP" and 2

#### Scenario: Group opens to its first five records

- **GIVEN** the group "Título sem cliente" has 36 records, the first being row 415 with key 894362
- **WHEN** the administrator opens it
- **THEN** it shows a table of "Linha de origem" and "Identificador" with the first five records in the order received, starting with 415 and 894362, and "5 de 36 registros"

#### Scenario: Every record on demand

- **WHEN** the administrator chooses "Ver todos os registros" in that group
- **THEN** the 36 records are shown with "36 de 36 registros", and "Mostrar menos" goes back to the first five

#### Scenario: Small group

- **GIVEN** a group with 3 records
- **WHEN** it is opened
- **THEN** the 3 records are shown with "3 de 3 registros" and no "Ver todos os registros"

#### Scenario: Record without key

- **GIVEN** a record of row 15360 with no key
- **WHEN** its group is opened
- **THEN** its identifier is "—" and it is chosen as "Linha 15360"

#### Scenario: Changing file closes the groups

- **GIVEN** a group of "Títulos" is open
- **WHEN** the administrator chooses "Pedidos" and then "Títulos" again
- **THEN** every group of "Títulos" is closed

#### Scenario: Unknown code

- **GIVEN** a group with the problem type `new_reason_code`
- **WHEN** its file is analysed
- **THEN** the group label is `new_reason_code`

#### Scenario: File without problems or corrections

- **GIVEN** a file with no correction and no problem
- **WHEN** it is analysed
- **THEN** it says "Nenhuma linha com correção", "Nenhuma correção" and "Nenhum problema registrado"

### Requirement: Problem detail with the original row and reason

Choosing a problem SHALL request `GET api/v1/historical-load/issues/{id}` and show a dialog titled "Detalhes da ocorrência", with a close button named "Fechar detalhes" at the end of its header and a "Fechar" button at its foot. The dialog SHALL start with the problem's label as its main heading, followed by one line of text with the file, "Linha N" and, when there is one, the outcome, separated by " · " (for example "titulos.csv · Linha 415 · Pendente"), with no pill.

When the original row is known, the dialog SHALL then show a summary of the fields worth reading first, taken from the row by the exact column name, with the value as received:

| File                                 | Summary field (column)                                        |
| ------------------------------------ | ------------------------------------------------------------- |
| `Clientes - Comercial.xlsx`          | "Razão social" (`Razão Social`), "Código do cliente" (`Cód.`) |
| `Pedidos 2025-2026 - Comercial.xlsx` | "Número do pedido" (`Nº Pedido`), "Produto" (`Produto`)       |
| `titulos.csv`                        | "Título" (`id_titulo`), "Valor original" (`valor`)            |

A field whose column is missing or empty SHALL be left out, and when no field remains, or the file is not one of these, no summary SHALL be shown. Below it, "Dados da linha original" SHALL list every column of the row in the order received as a table of "Campo de origem" and "Valor", each name and value exactly as received, an empty value shown as "—", followed by the note "Valores originais do arquivo de origem, preservados para auditoria." When the problem has no original row, the dialog SHALL say "Linha original não registrada nesta carga." and show neither summary nor table.

The dialog SHALL keep within the screen height, scrolling its content while its header and foot stay visible. A `404` SHALL say "Esta pendência não existe mais. Atualize a página." A `401` SHALL make the app check the session again, and a `403` SHALL say "Você não tem acesso a esta página" with no retry and also make the app check the session again. Any other failure SHALL say "Não foi possível abrir a pendência." with a "Tentar novamente" button. Closing the dialog, by either button or by Escape, SHALL return the focus to the chosen problem.

#### Scenario: Detail shows the row and the reason

- **GIVEN** the problem of row 415 of `titulos.csv` is `missing_customer_id`, pending, with the row `id_titulo` 894362, `id_cliente` empty, `num_pedido` 40718 and `valor` 7017,28
- **WHEN** the administrator chooses it
- **THEN** the dialog is titled "Detalhes da ocorrência", its main heading is "Título sem cliente", the line below says "titulos.csv · Linha 415 · Pendente", the summary shows "Título" 894362 and "Valor original" 7017,28, and "Dados da linha original" lists `id_titulo` 894362, `id_cliente` —, `num_pedido` 40718 and `valor` 7017,28 in that order, followed by "Valores originais do arquivo de origem, preservados para auditoria."

#### Scenario: Summary of an order row

- **GIVEN** a problem of `Pedidos 2025-2026 - Comercial.xlsx`, discarded, whose row has `Nº Pedido` 41241 and `Produto` P00052
- **WHEN** the administrator chooses it
- **THEN** the line says "Pedidos 2025-2026 - Comercial.xlsx · Linha N · Descartada" and the summary shows "Número do pedido" 41241 and "Produto" P00052

#### Scenario: Summary of a customer row

- **GIVEN** a problem of `Clientes - Comercial.xlsx` whose row has `Cód.` C0098 and `Razão Social` Construtora Floresta ME
- **WHEN** the administrator chooses it
- **THEN** the summary shows "Razão social" Construtora Floresta ME and "Código do cliente" C0098

#### Scenario: Summary leaves out what the row does not have

- **GIVEN** a problem of `titulos.csv` whose row has `id_titulo` 894362 and an empty `valor`
- **WHEN** the administrator chooses it
- **THEN** the summary shows "Título" 894362 and no "Valor original"

#### Scenario: No summary for an unknown file

- **GIVEN** a problem of `novos-clientes.csv` with a row
- **WHEN** the administrator chooses it
- **THEN** no summary is shown and "Dados da linha original" lists the row

#### Scenario: Problem without outcome

- **GIVEN** a problem of row 12 of `titulos.csv` with no outcome
- **WHEN** the administrator chooses it
- **THEN** the line says "titulos.csv · Linha 12" and nothing after it

#### Scenario: Problem without original row

- **GIVEN** the detail returns an empty row
- **WHEN** the administrator chooses the problem
- **THEN** the dialog says "Linha original não registrada nesta carga." and shows no summary and no "Dados da linha original"

#### Scenario: Problem no longer exists

- **GIVEN** the detail answers `404`
- **WHEN** the administrator chooses the problem
- **THEN** the dialog says "Esta pendência não existe mais. Atualize a página."

#### Scenario: Session or role changed before the detail

- **GIVEN** the detail answers `401` or `403`
- **WHEN** the administrator chooses the problem
- **THEN** the app checks the session again, and on `403` the dialog says "Você não tem acesso a esta página" with no "Tentar novamente"

#### Scenario: Detail fails and is retried

- **GIVEN** the detail answers `500` once and then `200`
- **WHEN** the administrator chooses the problem and then "Tentar novamente"
- **THEN** the dialog shows the original row

#### Scenario: Focus returns

- **WHEN** the administrator closes the dialog with "Fechar", with "Fechar detalhes" or with Escape
- **THEN** the focus is on the problem they had chosen

#### Scenario: Long row on a short screen

- **GIVEN** a row with eleven columns and a screen 600 px high
- **WHEN** the dialog is open
- **THEN** the dialog fits the screen, its content scrolls, and the title and "Fechar" stay visible

### Requirement: Report states

While the report loads, the screen SHALL show "Carregando a carga do histórico…" as a status. When no run was recorded (empty run), it SHALL show "Nenhuma carga registrada." and "Os números aparecem aqui depois que a carga do histórico rodar." On a failure or a response outside the contract it SHALL show "Não foi possível carregar a carga do histórico." with a "Tentar novamente" button that requests the report again, and SHALL NOT show a partial report. On `401` the app SHALL check the session again; on `403` the screen SHALL show "Você não tem acesso a esta página" and no report.

#### Scenario: Loading

- **WHEN** the report has not answered yet
- **THEN** "Carregando a carga do histórico…" is announced as a status

#### Scenario: No run recorded

- **GIVEN** the report answers `{ "run": null, "files": [] }`
- **WHEN** the screen is shown
- **THEN** it says "Nenhuma carga registrada." and shows no file

#### Scenario: Failure and retry

- **GIVEN** the report answers `500` and then `200`
- **WHEN** the administrator chooses "Tentar novamente"
- **THEN** the overview and the files are shown

#### Scenario: Response outside the contract

- **GIVEN** the report answers with a negative count
- **WHEN** the screen is shown
- **THEN** it shows the failure message and no file

#### Scenario: Role changed during the session

- **GIVEN** the report answers `403`
- **WHEN** the screen is shown
- **THEN** it says "Você não tem acesso a esta página" and shows no file

### Requirement: The report is accessible in both themes

The screen, the analysis with an open group, and the open dialog SHALL have no automated accessibility violations in the light and dark themes, at desktop and phone widths, without sideways scrolling. Every control SHALL be reachable and usable by keyboard, the current file SHALL be announced as current, an open group SHALL be announced as expanded, and the dialog SHALL keep the focus inside while open and close with Escape. Motion SHALL be removed when the viewer asks for reduced motion.

#### Scenario: No violations

- **WHEN** an automated accessibility check runs on the report, an open group and the open dialog, in the light and in the dark theme, at 1280 and 390 px
- **THEN** no violation is reported and nothing scrolls sideways

#### Scenario: Keyboard

- **WHEN** the administrator uses only the keyboard to choose the file "Títulos", open a group, show every record, choose a problem and close the dialog with Escape
- **THEN** each step works and the focus returns to the problem
