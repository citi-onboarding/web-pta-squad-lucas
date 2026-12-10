## Purpose

Lets an administrator check, on the web, what the latest run of the historical load did with each spreadsheet: how many rows were read, loaded, corrected, discarded and left pending, which corrections and problems were found by type, and the original row and reason of each problem.

## ADDED Requirements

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

### Requirement: Latest run and one card per spreadsheet

Below the heading, the screen SHALL say "Última carga: DD/MM/AAAA às HH:mm" from the run's recording time in the viewer's time zone, and "Rodar a carga de novo com os mesmos arquivos não duplica os números." Then it SHALL show one card per file, in the order received, headed by the file name, with four numbers labelled "Lidas", "Carregadas", "Descartadas" and "Pendentes", written with `.` between thousands. Under "Carregadas" it SHALL say "N com correção" with the corrected count ("Nenhuma com correção" for 0).

#### Scenario: Three files

- **GIVEN** the report has `Clientes - Comercial.xlsx`, `Pedidos 2025-2026 - Comercial.xlsx` and `titulos.csv`
- **WHEN** the screen is shown
- **THEN** three cards appear in that order, each headed by its file name

#### Scenario: Numbers of a card

- **GIVEN** `titulos.csv` read 8313, loaded 8216, corrected 364, discarded 43 and pending 54
- **WHEN** its card is shown
- **THEN** it shows "Lidas" 8.313, "Carregadas" 8.216 with "364 com correção", "Descartadas" 43 and "Pendentes" 54

#### Scenario: Recording time

- **GIVEN** the run was recorded at `2026-12-09T21:05:00.000Z` and the viewer is in `America/Recife`
- **WHEN** the screen is shown
- **THEN** it says "Última carga: 09/12/2026 às 18:05"

### Requirement: Corrections and problems by type

Each card SHALL list "Correções por tipo", one line per correction type with its Portuguese label and count, in the order received, or "Nenhuma correção" when there is none. Each card SHALL list "Problemas por tipo", one group per problem type and outcome, in the order received, each with its Portuguese label, an outcome tag ("Pendente", "Descartada" or "Vale o ERP") and its count, or "Nenhum problema registrado" when there is none. A group SHALL open to list its problems, each as "Linha N" followed by its key when the key is present. A code without a known label SHALL be shown as the code itself, and an empty outcome SHALL show no tag. The labels SHALL be:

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

#### Scenario: Problems grouped by type

- **GIVEN** `titulos.csv` has a group `missing_customer_id` `PENDING` with 36 problems and a group `discarded_duplicate_after_cleaning` `DISCARDED` with 37
- **WHEN** its card is shown
- **THEN** "Problemas por tipo" lists "Título sem cliente" with "Pendente" and 36, and "Linha repetida" with "Descartada" and 37

#### Scenario: ERP divergence

- **GIVEN** `Clientes - Comercial.xlsx` has a group `erp_override_credit_limit` `ERP_PREVAILED` with 2 problems
- **WHEN** its card is shown
- **THEN** the group shows "Limite diferente do ERP (vale o ERP)" with "Vale o ERP" and 2

#### Scenario: Group opens to its problems

- **WHEN** the administrator opens the group "Título sem cliente"
- **THEN** it lists "Linha 415 · 894362" and the other problems of the group in the order received

#### Scenario: Corrections by type

- **GIVEN** `titulos.csv` has `customer_resolved_by_name` 300 and `status_reconciled_from_payment_date` 64
- **WHEN** its card is shown
- **THEN** "Correções por tipo" lists "Cliente identificado pelo nome" 300 and "Status corrigido pela data de pagamento" 64

#### Scenario: Unknown code

- **GIVEN** a group with the problem type `new_reason_code`
- **WHEN** its card is shown
- **THEN** the group label is `new_reason_code`

#### Scenario: File without problems or corrections

- **GIVEN** a file with no correction and no problem
- **WHEN** its card is shown
- **THEN** it says "Nenhuma correção" and "Nenhum problema registrado"

### Requirement: Problem detail with the original row and reason

Choosing a problem SHALL request `GET api/v1/historical-load/issues/{id}` and show, in a dialog titled with the problem's label, the file, "Linha N", the reason (the label and the outcome tag) and "Linha original" as a list of every column name with its value, in the order received, an empty value shown as "—". When the problem has no original row, the dialog SHALL say "Linha original não registrada nesta carga." A `404` SHALL say "Esta pendência não existe mais. Atualize a página." A `401` SHALL make the app check the session again, and a `403` SHALL say "Você não tem acesso a esta página" with no retry and also make the app check the session again. Any other failure SHALL say "Não foi possível abrir a pendência." with a "Tentar novamente" button. Closing the dialog SHALL return the focus to the chosen problem.

#### Scenario: Detail shows the row and the reason

- **GIVEN** the problem of row 415 of `titulos.csv` is `missing_customer_id`, pending, with the row `id_titulo` 894362, `id_cliente` empty and `num_pedido` 40718
- **WHEN** the administrator chooses it
- **THEN** the dialog shows "Título sem cliente", "Pendente", `titulos.csv`, "Linha 415" and, under "Linha original", `id_titulo` 894362, `id_cliente` —, `num_pedido` 40718

#### Scenario: Problem without original row

- **GIVEN** the detail returns an empty row
- **WHEN** the administrator chooses the problem
- **THEN** the dialog says "Linha original não registrada nesta carga."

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

- **WHEN** the administrator closes the dialog
- **THEN** the focus is on the problem they had chosen

### Requirement: Report states

While the report loads, the screen SHALL show "Carregando a carga do histórico…" as a status. When no run was recorded (empty run), it SHALL show "Nenhuma carga registrada." and "Os números aparecem aqui depois que a carga do histórico rodar." On a failure or a response outside the contract it SHALL show "Não foi possível carregar a carga do histórico." with a "Tentar novamente" button that requests the report again, and SHALL NOT show a partial report. On `401` the app SHALL check the session again; on `403` the screen SHALL show "Você não tem acesso a esta página" and no report.

#### Scenario: Loading

- **WHEN** the report has not answered yet
- **THEN** "Carregando a carga do histórico…" is announced as a status

#### Scenario: No run recorded

- **GIVEN** the report answers `{ "run": null, "files": [] }`
- **WHEN** the screen is shown
- **THEN** it says "Nenhuma carga registrada." and shows no card

#### Scenario: Failure and retry

- **GIVEN** the report answers `500` and then `200`
- **WHEN** the administrator chooses "Tentar novamente"
- **THEN** the cards are shown

#### Scenario: Response outside the contract

- **GIVEN** the report answers with a negative count
- **WHEN** the screen is shown
- **THEN** it shows the failure message and no card

#### Scenario: Role changed during the session

- **GIVEN** the report answers `403`
- **WHEN** the screen is shown
- **THEN** it says "Você não tem acesso a esta página" and shows no card

### Requirement: The report is accessible in both themes

The screen, a card with an open group, and the open dialog SHALL have no automated accessibility violations in the light and dark themes, every control SHALL be reachable and usable by keyboard, and the dialog SHALL keep the focus inside while open and close with Escape.

#### Scenario: No violations

- **WHEN** an automated accessibility check runs on the report, an open group and the open dialog, in the light and in the dark theme
- **THEN** no violation is reported

#### Scenario: Keyboard

- **WHEN** the administrator uses only the keyboard to open a group, choose a problem and close the dialog with Escape
- **THEN** each step works and the focus returns to the problem
