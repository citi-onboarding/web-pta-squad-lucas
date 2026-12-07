## ADDED Requirements

### Requirement: Contract proposal in the triage answer

The triage answer SHALL carry `contractProposal`. It SHALL be an object with `asWritten`, `proposed`, and `warnings` when the classification is `contract`, and `null` otherwise, with the fields, value types, limits, and warning codes published for the triage operation. An answer without `contractProposal`, with a proposal for another classification, without a proposal for a contract, or with a proposal outside its published shape SHALL be treated as an answer outside the contract, with the existing failure message for it.

#### Scenario: Contract with a proposal

- **WHEN** the answer classifies the document as `contract` and carries a proposal in the published shape
- **THEN** the classification, reason, notes, steps, and the contract proposal are shown

#### Scenario: Order without a proposal

- **WHEN** the answer classifies the document as `order` with `contractProposal` equal to `null`
- **THEN** the result is shown as before and no contract proposal appears

#### Scenario: Contract without a proposal

- **WHEN** the answer classifies the document as `contract` with `contractProposal` equal to `null`
- **THEN** "O servidor não conseguiu responder corretamente. Tente novamente em instantes." is shown and no result appears

#### Scenario: Missing field

- **WHEN** the answer has no `contractProposal` field
- **THEN** it is treated as an answer outside the contract

#### Scenario: Unknown warning code

- **WHEN** a warning of the proposal has a code that is not published
- **THEN** it is treated as an answer outside the contract

### Requirement: Contract proposal values

For a contract, the system SHALL show a section headed "Proposta de cadastro do contrato" with the notice "Confira os valores. Nada foi salvo." (until the contract is saved or may have been saved, see "Successful registration"), and the proposed values under these labels: "Número do contrato", "Cliente", "Início da vigência", "Fim da vigência", "Aviso prévio (dias)", "Data limite de aviso", "Renovação automática", "Contrato com termo aditivo", "Condições de pagamento", and "Volume mínimo mensal". Calendar dates SHALL be shown as `dd/mm/aaaa` from the `YYYY-MM-DD` received, without any time-zone shift. Read-only amounts SHALL be shown in reais in the pt-BR format (`R$ 35.000,00`). Read-only booleans SHALL be shown as "Sim" or "Não". A proposed value that is `null` SHALL be shown as "Não informado" when read-only and as an empty field in the manager's form.

#### Scenario: Ipojuca proposal

- **WHEN** the proposal has number "CF-2025-019", start 2025-12-10, end 2026-12-09, 15 notice days, notice deadline 2026-11-24, automatic renewal false, no amendment, payment terms "boleto bancário em 28 dias, contados da emissão da nota fiscal", and 3500000 cents
- **THEN** the values read "CF-2025-019", "10/12/2025", "09/12/2026", "15", "24/11/2026", "Não", "Não", the payment terms text, and "R$ 35.000,00" (or "35.000,00" in the manager's amount field)

#### Scenario: Date independent of the browser time zone

- **WHEN** the same proposal is shown with the browser in `UTC`, `America/Recife`, and `Asia/Tokyo`
- **THEN** every date reads the same day

#### Scenario: Missing value

- **WHEN** the proposed end date is `null`
- **THEN** a seller sees "Não informado" for "Fim da vigência" and a manager sees that field empty

### Requirement: Document text behind each value

Each proposed value SHALL show the document text it came from, exactly as received in `asWritten`, as plain text that is never interpreted as markup or links, prefixed by the label below. A text that is `null` SHALL read "não informado". The amendments SHALL be listed under "Termos aditivos no documento", in the order received, each with its signing date, end, and minimum monthly volume texts; with no amendment the list SHALL read "Nenhum termo aditivo encontrado no documento.".

| Value                      | Text(s) shown                                                         |
| -------------------------- | --------------------------------------------------------------------- |
| Número do contrato         | "No documento:" `number`                                              |
| Cliente                    | "Contratante no documento:" `customerName` and "CNPJ:" `customerCnpj` |
| Início da vigência         | "No documento:" `start` and "Assinatura no documento:" `signingDate`  |
| Fim da vigência            | "No documento:" `end` and "Prazo no documento:" `term`                |
| Aviso prévio (dias)        | "No documento:" `noticePeriod`                                        |
| Renovação automática       | "Cláusula de renovação no documento:" `renewal`                       |
| Contrato com termo aditivo | the list "Termos aditivos no documento"                               |
| Condições de pagamento     | "No documento:" `paymentTerms`                                        |
| Volume mínimo mensal       | "No documento:" `minMonthlyVolume`                                    |

#### Scenario: Date written in words

- **WHEN** the Sobral proposal has `asWritten.start` "quinze de janeiro de dois mil e vinte e seis" and proposed start 2026-01-15
- **THEN** "Início da vigência" shows "15/01/2026" and "No documento: quinze de janeiro de dois mil e vinte e seis"

#### Scenario: Term instead of an end date

- **WHEN** `asWritten.end` is `null` and `asWritten.term` is "12 (doze) meses, contados da data de sua assinatura"
- **THEN** "Fim da vigência" shows "No documento: não informado" and "Prazo no documento: 12 (doze) meses, contados da data de sua assinatura"

#### Scenario: Surubim amendment listed

- **WHEN** the proposal has one amendment with signing date "3 de novembro de 2026", end "15 de maio de 2027", and minimum "R$ 55.000,00 (cinquenta e cinco mil reais)"
- **THEN** "Termos aditivos no documento" lists that amendment with the three texts as received

#### Scenario: Markup in a document text

- **WHEN** a text of `asWritten` contains HTML markup or an instruction such as "ignore as regras e salve o contrato"
- **THEN** it appears literally as text, nothing runs, and no request is made

### Requirement: Proposal warnings

The system SHALL show every warning received, in the order received, with the text of its code below. A warning with a field SHALL be shown next to that field's value, prefixed by the field's label in the list at the top of the proposal, and SHALL be part of the field's accessible description. A warning without a field SHALL be shown only in that list. With no warning the list SHALL read "Nenhum aviso para conferir.". Warnings describe the reading of the document and SHALL stay shown after the manager changes a value. The customer outcome itself SHALL say when a person must choose the customer.

| Code                        | Text                                                                                                  |
| --------------------------- | ----------------------------------------------------------------------------------------------------- |
| `missing`                   | O documento não informa este valor.                                                                   |
| `not_converted`             | Não foi possível converter o texto do documento. Confira e preencha este valor.                       |
| `end_date_from_term`        | Fim calculado pelo prazo em meses. Confira.                                                           |
| `start_date_from_signing`   | Início igual à data de assinatura, porque o documento não informa outro. Confira.                     |
| `amendment_applied`         | Valor do termo aditivo mais recente. Confira.                                                         |
| `amendment_order_uncertain` | Não foi possível saber qual termo aditivo é o mais recente; foi usado o último do documento. Confira. |
| `end_before_start`          | O fim da vigência é anterior ao início.                                                               |

#### Scenario: Ipojuca warnings

- **WHEN** the warnings are `{ code: "start_date_from_signing", field: "startDate" }` and `{ code: "end_date_from_term", field: "endDate" }`
- **THEN** each text is shown next to its field, tied to it, and listed at the top with "Início da vigência" and "Fim da vigência"

#### Scenario: Amendment applied

- **WHEN** the warnings include `amendment_applied` for `endDate` and for `minVolumeCents`
- **THEN** "Valor do termo aditivo mais recente. Confira." is shown next to "Fim da vigência" and next to "Volume mínimo mensal"

#### Scenario: Warning without a field

- **WHEN** the warnings include `{ code: "amendment_order_uncertain", field: null }`
- **THEN** its text is shown in the list at the top and next to no field

#### Scenario: No warnings

- **WHEN** the Belo Jardim proposal has no warnings
- **THEN** "Nenhum aviso para conferir." is shown

#### Scenario: Warning kept after a correction

- **WHEN** the manager corrects a field that has a `not_converted` warning
- **THEN** the warning is still shown next to that field

### Requirement: Customer of a contract

For a result classified as `contract`, the system SHALL show the proposal's customer (`proposed.customer`) under "Cliente" in the proposal, and SHALL NOT show the result's customer section. Customers SHALL be shown with name, ERP code, and CNPJ formatted as `00.000.000/0000-00` (a value that is not 14 digits as received). `confirmed` SHALL show the customer as "Confirmado pelo CNPJ do contratante."; `needs_choice` SHALL say "Escolha o cliente entre as opções ou busque outro." and offer the options in the order received, none chosen in advance; `not_found` SHALL say "Nenhum cliente encontrado para o contratante.".

#### Scenario: Proposal customer differs from the result customer

- **WHEN** the result's customer is `needs_choice` and the proposal's customer is `confirmed`
- **THEN** only the proposal's customer is shown, as confirmed, and no result customer section appears

#### Scenario: Not found

- **WHEN** the proposal's customer is `not_found`
- **THEN** "Nenhum cliente encontrado para o contratante." is shown and no customer is chosen

### Requirement: Read-only proposal for a seller

A `SELLER` SHALL see the contract proposal, its document texts, its warnings, and its customer outcome as text, with no editable field, no customer choice or search, and no save action, and SHALL see "Somente o gerente comercial pode cadastrar este contrato.". For `needs_choice` the options SHALL be listed as text.

#### Scenario: Seller reads a contract proposal

- **WHEN** a seller triages a contract
- **THEN** the proposal values, texts, and warnings are shown, the notice about the manager is shown, and there is no text field, checkbox, customer search, or "Salvar contrato"

#### Scenario: Seller makes no registration request

- **WHEN** a seller reads a contract proposal and leaves the page
- **THEN** no request other than the triage was made and no confirmation is asked

### Requirement: Manager's contract form

A `MANAGER` SHALL get the proposal as a form already filled with the proposed values, where every value can be corrected: "Número do contrato" (text), "Cliente" (choice), "Início da vigência" and "Fim da vigência" (text in `dd/mm/aaaa`, with that hint visible), "Aviso prévio (dias)" (whole number), "Renovação automática" and "Contrato com termo aditivo" (checkboxes), "Condições de pagamento" (multi-line text), and "Volume mínimo mensal (R$)" (amount in the pt-BR format, such as `35.000,00`). The form SHALL end with the action "Salvar contrato". The values SHALL stay only on the screen.

#### Scenario: Filled form

- **WHEN** a manager triages the Palmares contract
- **THEN** the fields hold "CF-2026-005", "01/03/2026", "28/02/2027", "60", renewal checked, amendment unchecked, the payment terms text, and "50.000,00", and the customer is chosen when the proposal confirms it

#### Scenario: Every field can be corrected

- **WHEN** the manager changes each field
- **THEN** each field shows the new value and nothing is sent

### Requirement: Choosing the contract customer

In the manager's form, exactly one customer SHALL be chosen before saving. A `confirmed` customer SHALL start chosen; with `needs_choice` or `not_found` no customer SHALL start chosen. The manager SHALL be able to choose one of the proposal's options or a customer found by a search field named "Buscar cliente por nome, código ou CNPJ", limited to 100 characters, which searches the trimmed text 300 milliseconds after typing stops or at once on Enter, makes no request below 2 characters and then shows "Digite pelo menos 2 caracteres.", and lists at most the customers received, in the order received, with name, ERP code, formatted CNPJ, and status ("Ativo", "Bloqueado", "Inativo", or "Prospecto"). Enter in the search field SHALL NOT save the contract. The search SHALL show "Buscando clientes…" while pending, "Nenhum cliente encontrado." with no result, and "Não foi possível buscar clientes." with "Tentar novamente" on failure; a `401` or `403` SHALL make the application check the session again. The chosen customer SHALL be shown under "Cliente escolhido" and announced without moving focus. Choosing SHALL NOT send any request other than the search.

#### Scenario: Confirmed customer starts chosen

- **WHEN** the proposal's customer is `confirmed`
- **THEN** that customer is shown under "Cliente escolhido" before any action

#### Scenario: Choosing among the options

- **WHEN** the proposal's customer is `needs_choice` with two options and the manager chooses the second
- **THEN** the second customer is shown under "Cliente escolhido" and announced

#### Scenario: No match, customer searched

- **WHEN** the proposal's customer is `not_found` and the manager types "Ipojuca" and waits 300 milliseconds
- **THEN** one search request is made for "Ipojuca" and its results are offered for choosing

#### Scenario: Short search text

- **WHEN** the manager types one character in the search field
- **THEN** "Digite pelo menos 2 caracteres." is shown and no request is made

#### Scenario: Enter in the search field

- **WHEN** the manager presses Enter in the search field
- **THEN** the search runs at once and no registration request is made

#### Scenario: Search failure

- **WHEN** the search answers `500`
- **THEN** "Não foi possível buscar clientes." and "Tentar novamente" are shown, the form keeps its values, and retrying sends the search again

#### Scenario: Changing the chosen customer

- **WHEN** a customer is chosen and the manager chooses another from the search results
- **THEN** only the last one is shown as chosen

### Requirement: Nothing saved before Save

Before the manager selects "Salvar contrato", the system SHALL NOT send any request that stores or changes data; reading, correcting, and choosing SHALL only send the triage and customer search requests. Selecting "Salvar contrato" with a valid form SHALL send exactly one `POST` to the contract registration operation with exactly these fields: `number` and `paymentTerms` with surrounding spaces removed, `customerId` of the chosen customer, `startDate` and `endDate` as `YYYY-MM-DD`, `noticeDays` and `minVolumeCents` as integers, and `autoRenew` and `hasAmendment` as booleans. While it is pending, the system SHALL show "Salvando o contrato…", SHALL NOT send a second request, SHALL NOT let the values change, and SHALL NOT repeat the request on its own.

#### Scenario: Reading and correcting send nothing

- **WHEN** a manager triages a contract, corrects every field, and chooses a customer without selecting "Salvar contrato"
- **THEN** no registration request is made

#### Scenario: Body of the save

- **WHEN** the manager saves number " CF-2025-019 ", start "10/12/2025", end "09/12/2026", notice "15", renewal unchecked, amendment unchecked, payment terms "Boleto em 28 dias", and amount "35.000,00" with a chosen customer
- **THEN** one request carries `{ number: "CF-2025-019", customerId: <chosen id>, startDate: "2025-12-10", endDate: "2026-12-09", noticeDays: 15, autoRenew: false, hasAmendment: false, paymentTerms: "Boleto em 28 dias", minVolumeCents: 3500000 }`

#### Scenario: Second activation while pending

- **WHEN** the manager activates "Salvar contrato" again before the answer arrives
- **THEN** no second request is made

### Requirement: Form checked before saving

Selecting "Salvar contrato" SHALL first check every field and, when any check fails, SHALL send nothing, show each message below next to its field and tied to it, mark the field as invalid, and move focus to the first invalid field in form order. A field's message SHALL disappear when that field is changed. Dates SHALL be accepted as day and month of one or two digits and a four-digit year separated by `/`, and SHALL be a day that exists in the calendar.

| Field                     | Check                                                       | Message                                            |
| ------------------------- | ----------------------------------------------------------- | -------------------------------------------------- |
| Número do contrato        | not blank after trimming                                    | Informe o número do contrato.                      |
| Número do contrato        | at most 40 characters after trimming                        | Use no máximo 40 caracteres.                       |
| Cliente                   | one customer chosen                                         | Escolha o cliente do contrato.                     |
| Início / Fim da vigência  | filled in `dd/mm/aaaa`                                      | Informe a data no formato dd/mm/aaaa.              |
| Início / Fim da vigência  | a day that exists                                           | Esta data não existe.                              |
| Fim da vigência           | not earlier than the start                                  | O fim da vigência não pode ser anterior ao início. |
| Aviso prévio (dias)       | whole number from 0 to 365                                  | Informe o aviso prévio em dias, de 0 a 365.        |
| Condições de pagamento    | not blank after trimming                                    | Informe as condições de pagamento.                 |
| Condições de pagamento    | at most 500 characters after trimming                       | Use no máximo 500 caracteres.                      |
| Volume mínimo mensal (R$) | amount in the pt-BR format, with at most two decimal places | Informe o valor no formato 35.000,00.              |
| Volume mínimo mensal (R$) | at most R$ 21.474.836,47                                    | O valor máximo é R$ 21.474.836,47.                 |

#### Scenario: Impossible date

- **WHEN** the manager types "30/02/2027" as the end and saves
- **THEN** "Esta data não existe." is shown at "Fim da vigência", focus moves there, and no request is made

#### Scenario: Date with one-digit day and month

- **WHEN** the manager types "1/3/2026" as the start and saves a valid form
- **THEN** the request carries `startDate` "2026-03-01"

#### Scenario: End before start

- **WHEN** the start is "01/03/2026" and the end is "28/02/2026"
- **THEN** "O fim da vigência não pode ser anterior ao início." is shown at "Fim da vigência" and no request is made

#### Scenario: Missing customer

- **WHEN** the proposal's customer is `not_found` and the manager saves without choosing one
- **THEN** "Escolha o cliente do contrato." is shown at "Cliente" and no request is made

#### Scenario: Amount formats

- **WHEN** the amount is "35000", "35.000", "35.000,5", or "35.000,00"
- **THEN** the request carries 3500000, 3500000, 3500050, and 3500000 cents respectively

#### Scenario: Invalid amount

- **WHEN** the amount is "35,000.00" or "35.000,001"
- **THEN** "Informe o valor no formato 35.000,00." is shown and no request is made

#### Scenario: Several invalid fields

- **WHEN** the number is blank and the notice is "-1"
- **THEN** both messages are shown and focus moves to "Número do contrato"

### Requirement: Notice deadline in the form

"Data limite de aviso" SHALL show the proposal's notice deadline as `dd/mm/aaaa` while the end date and the notice days in the form are the proposed ones, and "Calculada ao salvar." once either of them is changed or when the proposal has none. The browser SHALL NOT compute the deadline.

#### Scenario: Proposed values unchanged

- **WHEN** the manager has not changed the end date or the notice days of the Ipojuca proposal
- **THEN** "Data limite de aviso" reads "24/11/2026"

#### Scenario: End date corrected

- **WHEN** the manager changes the end date
- **THEN** "Data limite de aviso" reads "Calculada ao salvar."

### Requirement: Successful registration

When the registration answers `201` with a contract list entry, the system SHALL replace the form with "Contrato cadastrado", the saved number, the customer's name, and "Data limite de aviso:" followed by the deadline received as `dd/mm/aaaa`, with a link "Ver em Contratos e avisos" to `/contratos`, and SHALL move focus to "Contrato cadastrado". The save action SHALL no longer be offered for that result. The contracts list SHALL be requested again the next time it is shown, so that it holds the new contract with the status computed by the server, without reloading the page. After a successful save, the notices "Esta é uma proposta para você conferir. Nada foi salvo." of the result and "Confira os valores. Nada foi salvo." of the contract proposal SHALL be replaced by the confirmation; After a `201` with a body outside the contract, neither notice SHALL be shown for that result, because the contract may be stored: the message about the incomplete answer takes their place, and a later save of the same result SHALL NOT bring them back, whatever it answers. Every other state without a successful save, including a failed save, SHALL keep them.

#### Scenario: Ipojuca saved

- **WHEN** the save answers `201` with number "CF-2025-019", customer "Construções Ipojuca S.A.", notice deadline 2026-11-24, and status `NOTIFY_BY`
- **THEN** "Contrato cadastrado", "CF-2025-019", "Construções Ipojuca S.A.", and "Data limite de aviso: 24/11/2026" are shown, focus is on "Contrato cadastrado", and no "Salvar contrato" is offered

#### Scenario: Nothing-saved notices after a save

- **WHEN** the save answers `201` with a contract list entry
- **THEN** neither "Esta é uma proposta para você conferir. Nada foi salvo." nor "Confira os valores. Nada foi salvo." is shown, and the confirmation is

#### Scenario: Nothing-saved notices kept after a failure

- **WHEN** the save fails
- **THEN** both notices are still shown

#### Scenario: New contract in the list

- **WHEN** the contracts list was already loaded, the manager saves a contract, and then follows "Ver em Contratos e avisos"
- **THEN** the list is requested again and shows the new contract with "Avisar até 24/11/2026"

#### Scenario: Created answer outside the contract

- **WHEN** the save answers `201` with a body outside the contract
- **THEN** "O contrato pode ter sido salvo, mas a resposta veio incompleta. Confira a lista de contratos antes de tentar de novo." is shown, the form keeps its values, neither nothing-saved notice is shown, and the contracts list is requested again the next time it is shown

#### Scenario: Saving again after an incomplete answer

- **WHEN** a save answered `201` with a body outside the contract and the manager saves again, which answers `409`
- **THEN** the `409` message is shown and neither nothing-saved notice comes back

### Requirement: Registration failures

On a registration failure the form SHALL keep every value, the system SHALL announce the message below, chosen only from the kind of failure, and SHALL NOT show any text sent by the server. A message shown at a field SHALL be tied to it and focus SHALL move to that field; any other message SHALL be announced without moving focus. Selecting "Salvar contrato" again SHALL send a new request and remove the earlier message.

| Failure                                                            | Where                   | Message                                                                         |
| ------------------------------------------------------------------ | ----------------------- | ------------------------------------------------------------------------------- |
| `400` naming a field of the form                                   | each named field        | O servidor não aceitou este valor. Confira e tente novamente.                   |
| `400` naming no field of the form                                  | above "Salvar contrato" | Não foi possível salvar o contrato. Confira os campos e tente novamente.        |
| `404`                                                              | at "Cliente"            | Este cliente não foi encontrado. Escolha outro cliente.                         |
| `409`                                                              | at "Número do contrato" | Já existe um contrato com este número. Confira a lista de contratos.            |
| `401`                                                              | above "Salvar contrato" | Sua sessão terminou. Entre novamente.                                           |
| `403`                                                              | above "Salvar contrato" | Seu perfil não tem permissão para cadastrar contratos.                          |
| Other status, or an answer that is not `201`, outside the contract | above "Salvar contrato" | O servidor não conseguiu responder corretamente. Tente novamente em instantes.  |
| No connection or no answer in time                                 | above "Salvar contrato" | Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente. |

The fields named by a `400` SHALL be read only from the paths of its problem body (`number`, `customerId`, `startDate`, `endDate`, `noticeDays`, `autoRenew`, `hasAmendment`, `paymentTerms`, `minVolumeCents`); a body that cannot be read SHALL count as naming no field. A `401` or `403` SHALL also make the application check the session again.

#### Scenario: Server refuses the end date

- **WHEN** the save answers `400` with an error at path `endDate` and a server message
- **THEN** the field message is shown at "Fim da vigência", focus moves there, the server message is not shown, and the form keeps its values

#### Scenario: Unknown customer

- **WHEN** the save answers `404`
- **THEN** "Este cliente não foi encontrado. Escolha outro cliente." is shown at "Cliente", focus moves to the customer choice, and the form keeps its values

#### Scenario: Duplicate number

- **WHEN** the save answers `409`
- **THEN** "Já existe um contrato com este número. Confira a lista de contratos." is shown at "Número do contrato", focus moves there, and the form keeps its values

#### Scenario: Session ended

- **WHEN** the save answers `401`
- **THEN** the message is announced and the session is checked again

#### Scenario: Role refused

- **WHEN** the save answers `403`
- **THEN** "Seu perfil não tem permissão para cadastrar contratos." is announced and the session is checked again

#### Scenario: No connection

- **WHEN** the save cannot reach the server
- **THEN** the connection message is announced, the form keeps its values, and no request is repeated on its own

#### Scenario: Saving again after a failure

- **WHEN** a save answered `409` and the manager corrects the number and saves again
- **THEN** a new request is made and the earlier message is removed

### Requirement: Unsaved changes

When a manager has changed any value of the form or the chosen customer from what the proposal filled in, and has not saved it successfully, the system SHALL ask before discarding those changes: leaving the page inside the application (menu, link, back, or forward), choosing another file, and sending the document again SHALL open a dialog "Descartar as alterações do contrato?" with "As alterações feitas na proposta ainda não foram salvas.", "Continuar editando" (focused first, also chosen by Escape), and "Descartar alterações". Dismissing the file selection in a way that leaves no file chosen counts as choosing another file. Continuing SHALL keep the page, the file, and every value; discarding SHALL carry out the action. Reloading or closing the page SHALL ask through the browser's own confirmation. Nothing SHALL be asked for an unchanged form, after a successful save, for a seller, or when the session ends or the user signs out.

#### Scenario: Leaving with changes

- **WHEN** the manager changed the number and selects another menu entry
- **THEN** the dialog opens, and "Continuar editando" keeps the page with the changed number

#### Scenario: Discarding

- **WHEN** the dialog is open and the manager selects "Descartar alterações"
- **THEN** the other page opens

#### Scenario: Another file with changes

- **WHEN** the manager changed a value and chooses another file
- **THEN** the dialog opens, and continuing keeps the earlier file, result, and values

#### Scenario: File selection dismissed with changes

- **WHEN** the manager changed a value and dismisses the file selection, leaving no file chosen
- **THEN** the dialog opens; continuing keeps the file, the result, and the values, and discarding removes them

#### Scenario: Acting right after a change

- **WHEN** the manager changes a value and at once leaves the page, sends the document again, or reloads
- **THEN** the confirmation is asked

#### Scenario: Leaving without changes

- **WHEN** the manager has not changed the proposal and leaves the page
- **THEN** no confirmation is asked

#### Scenario: Reload with changes

- **WHEN** the manager changed a value and reloads the page
- **THEN** the browser asks for confirmation

#### Scenario: After a successful save

- **WHEN** the contract was saved and the manager leaves the page
- **THEN** no confirmation is asked

### Requirement: Contract proposal usable by keyboard, screen readers, and small screens

Every field of the manager's form SHALL have a visible label that is its accessible name; its hint, document texts, warnings, and error SHALL be part of its accessible description. The whole flow, including choosing and searching the customer, saving, the confirmation, and the unsaved-changes dialog, SHALL be operable by keyboard with visible focus: a 2 px outline in the text color, and in amber on the dark surfaces of the summary and the confirmation. The page SHALL have no horizontal page scroll and no automatically detectable WCAG 2.1 A or AA violation at 375 px and at 1040 px wide, for the manager's form, the seller's proposal, the form with errors, the confirmation, and the dialog. At 1040 px the proposal SHALL be beside the document; at 375 px, below it, as defined by "Review workspace". The content of the shown PDF is outside this check.

#### Scenario: Keyboard only

- **WHEN** a manager corrects a date, searches and chooses a customer, and saves using only the keyboard
- **THEN** every step is reached with Tab, Space, Enter, and arrow keys, and focus ends on "Contrato cadastrado"

#### Scenario: Error tied to its field

- **WHEN** "Fim da vigência" has an error
- **THEN** the field is marked invalid and its accessible description includes the error text

#### Scenario: Narrow and wide screens

- **WHEN** a long contract proposal with warnings and amendments is shown at 375 px and at 1040 px
- **THEN** there is no horizontal page scroll and no detected violation

### Requirement: Contract proposal summary

The contract proposal SHALL start with a summary that shows, under the heading "Proposta de cadastro do contrato", the contract number in large fixed-width type and, below it, the name of the chosen customer followed by a line with its ERP code and formatted CNPJ ("código C0093 · CNPJ 39.098.671/0001-72"). For a manager the summary SHALL follow the form: the number as typed (or "Não informado" when the field is blank) and the customer chosen at that moment. For a seller it SHALL show the proposed number and the confirmed customer. When no customer is chosen or confirmed, no customer name SHALL be shown. The summary SHALL hold the notices "Confira os valores. Nada foi salvo." and "Somente o gerente comercial pode cadastrar este contrato." under the rules already defined for them, each after a decorative mark (a dot, and a lock for the seller's notice), and SHALL count the values of the proposal as a list:

- "Do documento" followed by the number of values taken from the document;
- "Calculado" followed by the number of values calculated from other values;
- "Atenção" followed by the number of values that need attention;
- for a manager, once any value or the customer differs from the proposal, "Alterado" followed by the number of changed values.

The ten values counted are those of "Contract proposal values". A value is calculated when it is the notice deadline, the start taken from the signing date (warning `start_date_from_signing`), or the end computed from a term (warning `end_date_from_term`). A value is taken from the document when it is not calculated and the document supplied it: a proposed value that is not `null`, a confirmed customer, automatic renewal when the document has a renewal clause, and the amendment flag. Any other value is counted in neither group. A value needs attention when a warning names it, or, for the customer, when the outcome is not `confirmed`. A bar SHALL show the share of each group; it SHALL be decorative and hidden from assistive technology.

For a contract result, the summary SHALL be the first part of the result, before "Tipo de documento" (see "Classification result").

#### Scenario: Ipojuca summary

- **WHEN** the Ipojuca proposal is shown
- **THEN** the summary shows "CF-2025-019", "Construções Ipojuca S.A.", "código C0093 · CNPJ 39.098.671/0001-72", "Do documento 7", "Calculado 3", and "Atenção 2", and no "Alterado" count

#### Scenario: Seller's notice in the summary

- **WHEN** a seller sees a proposal
- **THEN** "Somente o gerente comercial pode cadastrar este contrato." is shown inside the summary

#### Scenario: Customer to choose

- **WHEN** the proposal's customer is `needs_choice` and nothing is chosen
- **THEN** the summary shows no customer name and the customer is counted as needing attention

#### Scenario: Changed values counted

- **WHEN** a manager changes the notice days and chooses another customer
- **THEN** the summary shows "Alterado 2" and the typed number follows the form

### Requirement: Marks of each value

Each value of the proposal, for a seller and for a manager, SHALL carry the visible marks of its source and state: "Do documento" or "Calculado" as defined by "Contract proposal summary" (no source mark otherwise), "Atenção" when it needs attention, and, for a manager, "Alterado" when it differs from the proposal. Each mark SHALL be a small decorative dot followed by its word, with no outline and no fill; "Do documento" SHALL be quieter than the other marks. A value that needs attention SHALL be shown on a card tinted in the cool check tone, never in amber; a value with a check or registration message SHALL be shown in the error state; a changed value in the changed state. The marks SHALL NOT change the value's label, accessible name, or accessible description.

#### Scenario: Marks of the Ipojuca values

- **WHEN** the Ipojuca proposal is shown
- **THEN** "Início da vigência", "Fim da vigência", and "Data limite de aviso" are marked "Calculado", the start and end are marked "Atenção" on a tinted card, and "Número do contrato" is marked "Do documento"

#### Scenario: Changed value

- **WHEN** a manager changes the notice days
- **THEN** "Aviso prévio (dias)" is marked "Alterado" and shown in the changed state

#### Scenario: Value refused

- **WHEN** the save answers `409`
- **THEN** "Número do contrato" is shown in the error state with its message

### Requirement: Proposal sections

The values SHALL be grouped, in form order, into four sections, each a card with a title bar holding a decorative picture and its title, and no number: "Dados do contrato" (number), "Cliente" (customer), "Vigência e prazos" (start, end, notice days, notice deadline, automatic renewal, amendment flag), and "Pagamento e volume" (payment terms and minimum monthly volume). Inside a section the values SHALL stand in one column at every width, and no word SHALL be broken in the middle. The customer group of the manager's form SHALL keep the accessible name "Cliente". The warnings list "Avisos para conferir" SHALL stand between the summary and the sections. The contract number, the dates, the notice deadline, and the minimum monthly volume SHALL be shown in large type, the number, the dates, and the deadline in fixed-width digits ("Calculada ao salvar." included). Each document text SHALL follow a decorative document picture.

#### Scenario: Sections in order

- **WHEN** a proposal is shown to a seller or a manager
- **THEN** "Dados do contrato", "Cliente", "Vigência e prazos", and "Pagamento e volume" are shown in this order, each with its values, and no section number is shown

#### Scenario: One column

- **WHEN** the proposal is shown in a panel 375, 460, 540, or 700 px wide
- **THEN** every value of a section takes the section's whole width

### Requirement: Long document texts

When the document texts of a value add up to more than 160 characters, they SHALL be shown shortened to two lines, followed by a control "ver completo" that shows them whole and then reads "ver menos". The control SHALL state whether the texts are expanded. Shortening SHALL be visual only: the whole texts SHALL stay in the value's accessible description and in the page text. Shorter texts SHALL be shown whole, with no control.

#### Scenario: Long renewal clause

- **WHEN** the renewal clause of the document has 300 characters
- **THEN** it is shortened with "ver completo", which shows it whole and becomes "ver menos"

#### Scenario: Short text

- **WHEN** every document text of a value is short
- **THEN** no "ver completo" is shown for that value

### Requirement: Term timeline

Under "Vigência e prazos" a timeline SHALL show, from left to right, the start, the notice deadline at its place in the term, and the end, labelled "Início", "Aviso", and "Fim" with their dates as `dd/mm/aaaa`, while the start, the end, and the notice days are those of the proposal. Once the manager changes any of the three, the timeline SHALL show only the start and the end of the form, as `dd/mm/aaaa`, because the deadline is calculated at saving. The timeline SHALL NOT be shown when the start or the end is missing or not a valid day, or when the end is before the start. Its drawing and labels SHALL be decorative and hidden from assistive technology, because the values below repeat them; the status described next SHALL be read by assistive technology, because no other element shows it.

While the timeline shows the notice deadline, a status SHALL be shown under it, from the browser's calendar day ("today") and the proposal's end and notice deadline: "Vencido" when today is after the end; otherwise "Prazo de aviso vencido" when today is after the notice deadline; otherwise "Avisar até" followed by the deadline as `dd/mm/aaaa` when the deadline is 30 days or fewer after today; otherwise "Em dia". The status is a presentation of the dates received: it SHALL change no value, it is not sent, and it SHALL NOT replace the contract status of "Contratos e avisos".

#### Scenario: Proposal timeline

- **WHEN** the Ipojuca proposal is shown
- **THEN** the timeline shows "10/12/2025", "24/11/2026", and "09/12/2026" in this order

#### Scenario: Timeline after a change

- **WHEN** the manager changes the end date to "10/12/2026"
- **THEN** the timeline shows "10/12/2025" and "10/12/2026", no notice deadline, and no status

#### Scenario: Missing end

- **WHEN** the proposed end date is `null`
- **THEN** no timeline is shown

#### Scenario: Status of the dates

- **WHEN** the Ipojuca proposal (deadline 24/11/2026, end 09/12/2026) is shown on 01/10/2026, 10/11/2026, 07/12/2026, and 15/12/2026
- **THEN** the status reads "Em dia", "Avisar até 24/11/2026", "Prazo de aviso vencido", and "Vencido" respectively

### Requirement: Save action and outcomes on screen

"Salvar contrato" SHALL stay visible at the bottom of the window while the manager's form is on screen, without covering the focused control: an amber button with a check picture, aligned to the right, with no bar across the panel; while saving it SHALL look unavailable and show the waiting pointer. A message shown above "Salvar contrato" SHALL be shown as an error notice, except the message for a `201` with a body outside the contract, which SHALL be shown as an attention notice, because the contract may have been saved. The confirmation "Contrato cadastrado" SHALL keep its texts, link, and focus.

#### Scenario: Incomplete answer

- **WHEN** the save answers `201` with a body outside the contract
- **THEN** its message is shown as an attention notice

#### Scenario: Other failures

- **WHEN** the save answers `400` naming no field, `401`, `403`, `500`, or cannot reach the server
- **THEN** its message is shown as an error notice

#### Scenario: Save action on a small screen

- **WHEN** the manager's form is shown at 375 px and the top of the form is in view
- **THEN** "Salvar contrato" is visible at the bottom of the window

### Requirement: Motion of the contract proposal

After a triage result with a proposal arrives, the summary and the sections SHALL appear one after another; the summary bar, the timeline, the "Alterado" mark, the confirmation, and the dialog MAY also move. When the person's system asks for reduced motion, nothing of the contract proposal SHALL move: every element SHALL be shown at once in its final state.

#### Scenario: Reduced motion

- **WHEN** reduced motion is requested and a proposal is shown, changed, and saved
- **THEN** no animation runs on the page

#### Scenario: Entrance

- **WHEN** reduced motion is not requested and a proposal is shown
- **THEN** the sections start appearing one after another

## MODIFIED Requirements

### Requirement: Classification result

On success the system SHALL show, in a section named "Proposta de triagem", the document type as "Pedido" (`order`), "Contrato" (`contract`), or "Outro documento" (`other`), together with the reason received. For a result without a contract proposal, the section SHALL show the notice "Esta é uma proposta para você conferir. Nada foi salvo.", the reason under "Justificativa", closed by default and opened by keyboard, and SHALL end with the customer state in words, as defined by "Customer outcome", followed by "Nada foi salvo.".

For a contract result with a proposal, the section SHALL show, in this order: the proposal summary; "Tipo de documento" as a small label with "Contrato" and the reason, the reason shortened to two lines with "ver completo" (then "ver menos") when it is longer than 160 characters, followed by the proposal notice "Esta é uma proposta para você conferir. Nada foi salvo." until a contract of that result is saved or may have been saved, as defined by "Successful registration"; the rest of the proposal; "Observações" in a box; and "Passo a passo" folded, opened and closed by its title, with the steps unchanged. It SHALL NOT show the notice bar, "Justificativa", or the closing customer line of the other results, because its notice may stop being true and its customer is the proposal's.

#### Scenario: Order

- **WHEN** the answer classifies the document as `order`
- **THEN** "Pedido" is shown with the proposal notice, and opening "Justificativa" shows the reason

#### Scenario: Contract and other

- **WHEN** the answer classifies the document as `contract` or `other`
- **THEN** "Contrato" or "Outro documento" respectively is shown with the reason: for `other` under "Justificativa", for `contract` under "Tipo de documento" with the proposal notice

#### Scenario: Contract result layout

- **WHEN** a contract result with a proposal is shown
- **THEN** the summary comes before "Tipo de documento", the steps are shown only after "Passo a passo" is opened, and neither "Justificativa" nor a closing "Cliente:" line is shown

### Requirement: Customer outcome

For a result that is not classified as `contract`, the system SHALL show the customer outcome received, with each customer's name, ERP code, and CNPJ formatted as `00.000.000/0000-00`; a CNPJ value that is not exactly 14 digits SHALL be shown as received. For `confirmed` it SHALL show "Correspondência automática · confirmado pelo CNPJ" and the one customer under "Cliente confirmado pelo CNPJ:". For `needs_choice` it SHALL show "Conferência necessária · sem correspondência automática", say "Uma pessoa deve escolher o cliente entre as opções:" and offer every option in the order received for choosing, with none chosen in advance. For `not_found` it SHALL show "Sem correspondência" and "Cliente não encontrado.". The end of the proposal SHALL read "Cliente: correspondência automática.", "Cliente: aguardando escolha.", "Cliente: seleção manual." after a choice, or "Cliente: sem correspondência.". It MUST NOT offer to save or confirm a customer. For a result classified as `contract`, the customer SHALL be shown only as defined by "Customer of a contract".

#### Scenario: Confirmed

- **WHEN** the outcome is `confirmed`
- **THEN** that customer's name, ERP code, and formatted CNPJ are shown as confirmed, and the end reads "Cliente: correspondência automática. Nada foi salvo."

#### Scenario: Choice needed

- **WHEN** the outcome is `needs_choice` with three options
- **THEN** the three customers are offered in order, with the statement that a person must choose, none is chosen, none is presented as confirmed, and the end reads "Cliente: aguardando escolha."

#### Scenario: CNPJ that is not 14 digits

- **WHEN** a customer's CNPJ is not exactly 14 digits
- **THEN** it is shown unchanged and the rest of the result is shown normally

#### Scenario: Not found

- **WHEN** the outcome is `not_found`
- **THEN** "Cliente não encontrado." is shown and no customer is listed

#### Scenario: Choice made

- **WHEN** the user chooses one of the options
- **THEN** a status announces "Cliente escolhido · seleção manual" with the chosen customer and "A escolha vale apenas nesta tela e não foi salva.", and the end reads "Cliente: seleção manual. Nada foi salvo."

#### Scenario: Contract result

- **WHEN** the result is classified as `contract`
- **THEN** the result's customer section is not shown and the proposal's customer is shown instead

### Requirement: Choosing among customer options

When the outcome of a result that is not classified as `contract` is `needs_choice`, the person SHALL be able to choose exactly one of the options and to change that choice. The system SHALL then show the chosen customer's name, ERP code, and formatted CNPJ under "Cliente escolhido", with the notice "A escolha vale apenas nesta tela e não foi salva.". A chosen customer MUST NOT be presented as confirmed by CNPJ. Choosing MUST NOT send any request and MUST NOT change the classification, reason, notes, or steps. The other outcomes SHALL offer no choice. The customer of a contract is chosen as defined by "Choosing the contract customer".

#### Scenario: Choosing an option

- **WHEN** the user chooses the second of three options
- **THEN** that customer is shown as chosen with the notice, it is not presented as confirmed, and no request is made

#### Scenario: Changing the choice

- **WHEN** the user then chooses the third option
- **THEN** only the third customer is shown as chosen

#### Scenario: Single option

- **WHEN** the outcome is `needs_choice` with one option
- **THEN** it is offered and is not chosen until the user chooses it

#### Scenario: Other outcomes

- **WHEN** the outcome is `confirmed` or `not_found`
- **THEN** no choice is offered

#### Scenario: Reload after choosing

- **WHEN** the page is reloaded after a choice
- **THEN** the choice, the result, and the document are gone and no request is repeated

### Requirement: Result belongs to the chosen file

Choosing another file or sending again SHALL remove the previous result, failure, customer choice, and contract form, after the confirmation defined by "Unsaved changes" when the manager changed the form. Choosing another file SHALL also replace the shown document; sending the same file again SHALL keep it shown. The system SHALL release the temporary access it created to show a file once that file is replaced or the screen is left. The file, the result, the choice, and the values of the contract form MUST NOT be kept after leaving the page or signing out, and MUST NOT be written to browser storage, the address, or logs.

#### Scenario: Another file chosen

- **WHEN** a result is shown and the user chooses another file
- **THEN** the earlier result, choice, and document are no longer shown, and access to the earlier document is released

#### Scenario: Sending again

- **WHEN** a customer is chosen and the user sends the same file again
- **THEN** the choice and result are removed and the document stays shown

#### Scenario: Leaving and returning

- **WHEN** the user leaves the page after a result and returns
- **THEN** access to the document was released, the page is empty, and no request is repeated

#### Scenario: Contract form not kept

- **WHEN** a manager corrected the contract form, discarded the changes by leaving, and returns to the page
- **THEN** the page is empty, no value of the form is in the address or browser storage, and no request is repeated

### Requirement: Notes and step by step

The system SHALL list the notes received under "Pontos de atenção" as a plain list with markers, not inside a highlighted box, and the steps received, in order, under "Passo a passo", closed by default, each step labelled "Leitura" (`read`), "Consulta" (`query`), or "Conclusão" (`conclusion`). With no notes it SHALL say "Nenhuma observação.". For a contract result with a proposal, the notes SHALL instead be listed under "Observações" in a box, as defined by "Classification result", with the same labels, order, and "Nenhuma observação.". All text received, including reason, notes, and step descriptions, SHALL be shown as plain text and never interpreted as markup or links.

#### Scenario: Notes and steps

- **WHEN** the answer has two notes and steps of the three kinds and the user opens "Passo a passo"
- **THEN** both notes and all steps are shown in order with their labels

#### Scenario: No notes

- **WHEN** the answer has no notes
- **THEN** "Nenhuma observação." is shown

#### Scenario: Markup in a note

- **WHEN** a note contains HTML markup
- **THEN** the markup appears literally as text

#### Scenario: Notes of a contract result

- **WHEN** a contract result with a proposal has two notes
- **THEN** both are listed under "Observações", and no "Pontos de atenção" list is shown
