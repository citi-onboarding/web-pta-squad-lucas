## MODIFIED Requirements

### Requirement: Search as the person types

The page SHALL show the title "Clientes", the subtitle "Consulte o cadastro e a situação comercial dos clientes." and a section "Consulta de clientes" with a search field named "Buscar cliente por nome, código ou CNPJ", with the placeholder "Buscar por nome, código ou CNPJ", limited to 100 characters. It SHALL search the trimmed text 120 milliseconds after the person stops typing, or at once on Enter. With an empty text it SHALL request `q=` and list the reader's customers, in the order received, with their count. There SHALL be no minimum length: a text of one or more characters, a single letter, digit or symbol included, SHALL be searched after the pause like any other, and no hint about its length SHALL be shown. A text that is empty after the trim, such as spaces only, SHALL be applied at once, without waiting for the pause, and SHALL list the reader's customers. A field with text SHALL offer "Limpar busca", which empties it and returns the focus to it.

#### Scenario: List on open

- **WHEN** the page opens without a search text
- **THEN** a request is made with an empty `q` and the customers and their count are shown

#### Scenario: A single character

- **WHEN** the page opens or the list is shown and the person types one character, such as "a" or "5", and stops
- **THEN** one request is made with that character as `q`, 120 milliseconds after the keystroke, and no hint about the length is shown

#### Scenario: A single symbol

- **WHEN** the person types "%", "_" or "\" alone and stops
- **THEN** one request is made with that character as `q`

#### Scenario: Only spaces

- **WHEN** the person types spaces only
- **THEN** the list of the reader's customers is requested, with an empty `q`, at once, and no hint is shown

#### Scenario: Pause in typing

- **WHEN** the person types " maracatu " and stops
- **THEN** a single request is made with `q=maracatu`, 120 milliseconds after the last keystroke

#### Scenario: Enter

- **WHEN** the person presses the Enter key in the field before the pause ends
- **THEN** the request is made at once

#### Scenario: Erasing down to one character

- **WHEN** results are shown and the person erases the text down to one character
- **THEN** that character is searched after the pause, with no hint, and the rows of the earlier text are not shown as its answer

#### Scenario: Erasing the whole text

- **WHEN** results are shown and the person erases the field
- **THEN** the list of the reader's customers is requested at once

#### Scenario: Clear the search

- **WHEN** the person activates "Limpar busca"
- **THEN** the field is empty and focused, and the list of customers is shown

### Requirement: Search results

Results SHALL be shown in the order received, in a table with the columns "Cliente", "CNPJ", "Cidade/UF", "Situação" and, for the roles listed below, "Vendedor". "Cliente" SHALL show the name as a link to the card and the customer code below it, named "Código" for assistive technology; CNPJ SHALL read `00.000.000/0000-00`; "Situação" SHALL show the status text beside a decorative dot. The whole row SHALL open the card when clicked, while the link remains the keyboard and screen reader path. Only `MANAGER` and `FINANCE` SHALL also see the seller, or "Sem vendedor"; this is an explicit list of roles. `SELLER` and any other role, including one added later, SHALL NOT see a seller column. Statuses SHALL read "Ativo", "Bloqueado", "Inativo" and "Prospecto". The number of results SHALL be shown in the section header and announced as "1 cliente encontrado" or "N clientes encontrados".

#### Scenario: Results for a manager or finance

- **WHEN** a manager or a finance user searches and customers are returned, one without a seller
- **THEN** each row shows the listed fields and the seller, and the customer without one shows "Sem vendedor"

#### Scenario: Results for a seller

- **WHEN** a seller searches
- **THEN** no seller column is shown

#### Scenario: Roles outside the list

- **WHEN** the role is any other than `MANAGER` and `FINANCE`
- **THEN** no seller information is shown, in the results or on the card

#### Scenario: Status labels

- **WHEN** results hold each of the four statuses
- **THEN** each shows its Portuguese label

#### Scenario: Row opens the card

- **WHEN** the person clicks outside the link in a result row
- **THEN** that customer's card opens, with "Voltar à busca" returning to the same text

### Requirement: Search states

While a search is pending the page SHALL announce "Buscando clientes…", show placeholder rows and SHALL NOT show results of another text. An empty answer SHALL show "Nenhum cliente encontrado.", adding "Digite os acentos como no cadastro." only for a searched text. A search with 20 results SHALL show "Mostrando 20 clientes. Refine a busca para ver outros.", and a list with 100 results "Mostrando 100 clientes. Busque para ver os outros.", both below the table. A request for a text that is no longer the one being searched SHALL be cancelled.

#### Scenario: Pending

- **WHEN** a new text is being searched
- **THEN** the pending message is announced and the previous results are not shown

#### Scenario: Empty

- **WHEN** the answer holds no customer
- **THEN** the empty message and the accent hint are shown once

#### Scenario: Limit reached

- **WHEN** the answer holds 20 customers
- **THEN** the refine message is shown; with 19 it is not

#### Scenario: List limit reached

- **WHEN** the list of an empty text holds 100 customers
- **THEN** the list message is shown; with 20 no message is

#### Scenario: Superseded text

- **WHEN** the text changes while the search for the previous text is pending
- **THEN** the request for the previous text is cancelled

#### Scenario: Answers out of order

- **WHEN** the answer to an earlier text arrives after the answer to the current one
- **THEN** only the answer to the current text is shown

### Requirement: Search failures

A failed search SHALL show "Não foi possível buscar os clientes." with a reason chosen from the kind of failure, and server text SHALL NOT be shown. Connection and server failures SHALL offer "Tentar novamente". While a retry is in flight the failure message, its reason and the retry action SHALL stay on screen, with the action marked unavailable, showing a turning indicator and not starting another request, so that keyboard focus stays where it was; the pending message SHALL be announced too. A refused request (`400`) SHALL ask the person to change the text. On `401` the session SHALL be checked again; on `403` the page SHALL also show no customer data.

#### Scenario: Server or connection failure

- **WHEN** the search fails with a server or connection error
- **THEN** the message, a safe reason and "Tentar novamente" are shown, and retrying searches again

#### Scenario: Retry in flight

- **WHEN** the person activates "Tentar novamente" and the answer is not back
- **THEN** the failure message, the reason and the action stay on screen, the action keeps the focus, is marked unavailable and shows the turning indicator, and activating it again makes no request
- **AND** when the answer is a success the failure is replaced by the results, and when it is a failure the action is available again and keeps the focus

#### Scenario: Server text

- **WHEN** a failed answer carries a title, a detail or a message
- **THEN** none of them is shown, and the text on screen is the one chosen from the kind of failure

#### Scenario: Refused text

- **WHEN** the answer is `400`
- **THEN** the page shows "Altere o texto e tente novamente." and no retry action

#### Scenario: Session ended

- **WHEN** the answer is `401`
- **THEN** the session is checked again and the person is taken to the sign-in screen

#### Scenario: Access refused

- **WHEN** the answer is `403`
- **THEN** "Você não tem acesso a esta página" is shown with no customer data, and the session is checked again

#### Scenario: Refused while results are shown

- **WHEN** results were shown and a later search for any text, including one answered before, is answered with `401` or `403`
- **THEN** no earlier row is shown

#### Scenario: Answer outside the contract

- **WHEN** the search answer does not match the published contract
- **THEN** the failure message, a safe reason and "Tentar novamente" are shown, and no result is drawn

### Requirement: Card identity

The card SHALL open with "Voltar à busca" and a header holding the name as its main heading, followed by the customer code, the segment and the status, named "Código", "Segmento" and "Situação" for assistive technology, and the "Novo pedido" action with its reason when unavailable. Below the credit section, label and value pairs SHALL show "CNPJ", "Cidade/UF" and, when shown, "Vendedor". Only `MANAGER` and `FINANCE` SHALL see the portfolio seller; when there is none they SHALL see "Sem vendedor" and, when stored, "Vendedor no ERP:" with the ERP seller name. `SELLER` and any other role SHALL NOT see seller information.

The credit amounts SHALL be label and value pairs in a section headed "Situação de crédito", and the overdue receivables SHALL be in a section headed "Títulos vencidos", beside the "Risco de perda" section on wide screens and above it on narrow ones.

#### Scenario: Identity

- **WHEN** a card is opened
- **THEN** the name, code, segment and status label are shown in the header, and CNPJ and city/state below the credit section

#### Scenario: Seller information by role

- **WHEN** a manager or finance user opens a card
- **THEN** the seller is shown, or "Sem vendedor" with the ERP seller name
- **AND** a seller opening a card sees neither

### Requirement: Credit block

The section "Situação de crédito" SHALL show "Limite de crédito", "Em aberto", "Vencido" and "Crédito disponível" in reais. A negative available credit SHALL keep its minus sign and SHALL also show "Limite excedido em <amount>", so that it does not depend on color. When the limit is zero or below, the section SHALL show "Sem limite de crédito cadastrado." in place of the usage bar.

#### Scenario: Amounts

- **WHEN** a card is opened
- **THEN** the four amounts are shown as received

#### Scenario: Negative available credit

- **WHEN** the available credit is -30000 cents
- **THEN** it shows -R$ 300,00 and "Limite excedido em R$ 300,00"

#### Scenario: No limit registered

- **WHEN** the limit is 0 cents
- **THEN** "Sem limite de crédito cadastrado." is shown and no usage bar

### Requirement: Overdue receivables

The card SHALL list the overdue receivables in the order received in a table with "Título", "Parcela", "Vencimento" as `DD/MM/AAAA`, "Valor" and "Atraso" as "1 dia" or "N dias", with "1 título" or "N títulos" in the section header and a last row "Total vencido" with the overdue amount of the credit section, as received. Without any it SHALL say "Nenhum título vencido." with no table and no total.

#### Scenario: Overdue list

- **WHEN** receivables are overdue by 30 days and 1 day
- **THEN** both are listed with their fields, "30 dias" and "1 dia", the header shows "2 títulos" and the total row shows the overdue amount received

#### Scenario: Order as received

- **WHEN** the server sends the receivables in an order that no column follows
- **THEN** they are listed in that order, not sorted by the page, followed by the total row

#### Scenario: Nothing overdue

- **WHEN** the list is empty
- **THEN** "Nenhum título vencido." is shown

### Requirement: Reserved risk space

The card SHALL show a "Risco de perda" section saying "Ainda não disponível." and "Sem avaliação calculada, o risco não deve ser considerado baixo.", whatever the answer holds for risk.

#### Scenario: Risk space

- **WHEN** a card is opened, with the risk empty or filled by a later backend
- **THEN** the section shows only "Ainda não disponível." and the note that the risk must not be taken as low
