## Purpose

Lets sellers, the sales manager and finance find a customer and read its card, to know its credit situation and whether a new order can be started.

## ADDED Requirements

### Requirement: Access by role

The search and the card SHALL be offered to `SELLER`, `MANAGER` and `FINANCE`. Any other role SHALL be told it has no access, and no customer request SHALL be made.

#### Scenario: Administrator

- **WHEN** an `ADMIN` opens `/clientes` or a customer card address
- **THEN** the page says "Você não tem acesso a esta página" and no customer request is made

### Requirement: Search as the person types

The page SHALL offer a search field named "Buscar cliente por nome, código ou CNPJ", limited to 100 characters. It SHALL search the trimmed text 300 milliseconds after the person stops typing, or at once on Enter. With an empty text it SHALL request `q=` and list the reader's customers, in the order received, with their count. There SHALL be no minimum length: a text of one or more characters, a single letter, digit or symbol included, SHALL be searched after the pause like any other, and no hint about its length SHALL be shown. A text that is empty after the trim, such as spaces only, SHALL be applied at once, without waiting for the pause, and SHALL list the reader's customers.

#### Scenario: List on open

- **WHEN** the page opens without a search text
- **THEN** a request is made with an empty `q` and the customers and their count are shown

#### Scenario: A single character

- **WHEN** the page opens or the list is shown and the person types one character, such as "a" or "5", and stops
- **THEN** one request is made with that character as `q`, 300 milliseconds after the keystroke, and no hint about the length is shown

#### Scenario: A single symbol

- **WHEN** the person types "%", "_" or "\" alone and stops
- **THEN** one request is made with that character as `q`

#### Scenario: Only spaces

- **WHEN** the person types spaces only
- **THEN** the list of the reader's customers is requested, with an empty `q`, at once, and no hint is shown

#### Scenario: Pause in typing

- **WHEN** the person types " maracatu " and stops
- **THEN** a single request is made with `q=maracatu`

#### Scenario: Enter

- **WHEN** the person presses the Enter key in the field before the pause ends
- **THEN** the request is made at once

### Requirement: Search results

Results SHALL be shown in the order received, with name (a link to the card), customer code, CNPJ as `00.000.000/0000-00`, city and state, and status. Only `MANAGER` and `FINANCE` SHALL also see the seller, or "Sem vendedor"; this is an explicit list of roles. `SELLER` and any other role, including one added later, SHALL NOT see a seller column. Statuses SHALL read "Ativo", "Bloqueado", "Inativo" and "Prospecto". The number of results SHALL be announced as "1 cliente encontrado" or "N clientes encontrados".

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

### Requirement: Search states

While a search is pending the page SHALL show "Buscando clientes…" and SHALL NOT show results of another text. An empty answer SHALL show "Nenhum cliente encontrado.", adding "Digite os acentos como no cadastro." only for a searched text. A search with 20 results SHALL show "Mostrando 20 clientes. Refine a busca para ver outros.", and a list with 100 results "Mostrando 100 clientes. Busque para ver os outros.". A request for a text that is no longer the one being searched SHALL be cancelled.

#### Scenario: Pending

- **WHEN** a new text is being searched
- **THEN** the pending message is shown and the previous results are not

#### Scenario: Empty

- **WHEN** the answer holds no customer
- **THEN** the empty message and the accent hint are shown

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

A failed search SHALL show "Não foi possível buscar os clientes." with a reason chosen from the kind of failure, and server text SHALL NOT be shown. Connection and server failures SHALL offer "Tentar novamente". While a retry is in flight the failure message, its reason and the retry action SHALL stay on screen, with the action marked unavailable and not starting another request, so that keyboard focus stays where it was; the pending message SHALL be shown too. A refused request (`400`) SHALL ask the person to change the text. On `401` the session SHALL be checked again; on `403` the page SHALL also show no customer data.

#### Scenario: Server or connection failure

- **WHEN** the search fails with a server or connection error
- **THEN** the message, a safe reason and "Tentar novamente" are shown, and retrying searches again

#### Scenario: Retry in flight

- **WHEN** the person activates "Tentar novamente" and the answer is not back
- **THEN** the failure message, the reason and the action stay on screen, the action keeps the focus and is marked unavailable, and activating it again makes no request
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

### Requirement: Search text in the address

The trimmed search text SHALL be kept in `?q=`, replacing the current history entry. Opening an address with `?q=` SHALL fill the field and search; a longer text SHALL be cut to 100 characters.

#### Scenario: Address follows the search

- **WHEN** the person searches
- **THEN** the address holds `?q=` with the text and no history entry is added per keystroke

#### Scenario: Open with a text

- **WHEN** `/clientes?q=maracatu` is opened
- **THEN** the field holds "maracatu" and the results are shown

#### Scenario: Text too long in the address

- **WHEN** the address holds a text over 100 characters
- **THEN** only the first 100 are searched

#### Scenario: Menu entry clears the search

- **WHEN** the person chooses "Clientes" in the menu while a search is shown
- **THEN** the field is empty and the list of customers is shown

#### Scenario: Back from a card

- **WHEN** the person opens a card from the results and uses "Voltar à busca" or the browser's back
- **THEN** the same text and results are shown

### Requirement: Card identity

The card SHALL show the name as its main heading, and customer code, CNPJ, city and state, segment and status. Only `MANAGER` and `FINANCE` SHALL see the portfolio seller; when there is none they SHALL see "Sem vendedor" and, when stored, the ERP seller name. `SELLER` and any other role SHALL NOT see seller information.

Identity fields SHALL be label and value pairs labelled "Código", "CNPJ", "Cidade/UF", "Segmento", "Situação" and, when shown, "Vendedor". The credit amounts SHALL be label and value pairs too, in a section headed "Crédito", and the overdue receivables SHALL be in a section headed "Títulos vencidos".

#### Scenario: Identity

- **WHEN** a card is opened
- **THEN** the identity fields and the status label are shown

#### Scenario: Seller information by role

- **WHEN** a manager or finance user opens a card
- **THEN** the seller is shown, or "Sem vendedor" with the ERP seller name
- **AND** a seller opening a card sees neither

### Requirement: Credit block

The card SHALL show "Limite de crédito", "Em aberto", "Vencido" and "Crédito disponível" in reais. A negative available credit SHALL keep its minus sign and SHALL also show "Limite excedido em <amount>", so that it does not depend on color.

#### Scenario: Amounts

- **WHEN** a card is opened
- **THEN** the four amounts are shown as received

#### Scenario: Negative available credit

- **WHEN** the available credit is -30000 cents
- **THEN** it shows -R$ 300,00 and "Limite excedido em R$ 300,00"

### Requirement: Credit usage bar

When the credit limit is above zero, the card SHALL show, under the credit amounts, a bar of the share of the limit that is committed, in two parts, open and overdue, with a legend "Em aberto", "Vencido" and "Crédito disponível". The bar SHALL be described in words as "<N>% do limite de crédito está comprometido: <open> em aberto e <overdue> vencido", where N is open plus overdue over the limit, rounded down to a whole percent, so that 100 appears only when open plus overdue reach the limit, and kept between 0 and 100, and the amounts are written as in the credit block. Negative amounts SHALL count as zero. Each part SHALL take its exact share of the bar; when open plus overdue exceed the limit, the two parts SHALL fill the whole bar in proportion to their amounts. A nonzero open amount SHALL stay visible however small it is. When the limit is zero or below, the bar SHALL NOT be shown.

Whenever the bar is shown, the card SHALL also show the visible text "<N>% do limite comprometido", where N is the same whole percent as in the bar's description, available to assistive technology too. When the bar is not shown, this text SHALL NOT be shown.

#### Scenario: Usage within the limit

- **WHEN** the limit is 1000000 cents, 300000 are open and 200000 are overdue
- **THEN** the bar is described as "50% do limite de crédito está comprometido: R$ 3.000,00 em aberto e R$ 2.000,00 vencido"

#### Scenario: Usage above the limit

- **WHEN** the limit is 100000 cents, 80000 are open and 60000 are overdue
- **THEN** the description says 100%, and the open and overdue parts fill the whole bar in the proportion 4 to 3

#### Scenario: Whole percent

- **WHEN** the limit is 300000 cents and only 100000 are open, or only 200000 are overdue
- **THEN** the description says 33% or 67%, while the part takes exactly one third or two thirds of the bar

#### Scenario: Just under the limit

- **WHEN** open plus overdue are 99.6% of the limit
- **THEN** the card shows "99% do limite comprometido"

#### Scenario: Nothing committed

- **WHEN** the limit is above zero and nothing is open or overdue
- **THEN** the description says 0% and neither part takes any share

#### Scenario: No limit

- **WHEN** the limit is 0 cents
- **THEN** no usage bar is shown
- **AND** no "do limite comprometido" text is shown

#### Scenario: Visible percentage within the limit

- **WHEN** the limit is 4700000 cents, 37779 are open and 1050415 are overdue
- **THEN** "23% do limite comprometido" is shown

#### Scenario: Visible percentage above the limit

- **WHEN** the limit is 100000 cents, 80000 are open and 60000 are overdue
- **THEN** "100% do limite comprometido" is shown

#### Scenario: Visible percentage without debts

- **WHEN** the limit is above zero and nothing is open or overdue
- **THEN** "0% do limite comprometido" is shown

### Requirement: Overdue receivables

The card SHALL list the overdue receivables in the order received with number, installment, due date as `DD/MM/AAAA`, amount and "1 dia" or "N dias" of delay. Without any it SHALL say "Nenhum título vencido.".

#### Scenario: Overdue list

- **WHEN** receivables are overdue by 30 days and 1 day
- **THEN** both are listed with their fields, "30 dias" and "1 dia"

#### Scenario: Order as received

- **WHEN** the server sends the receivables in an order that no column follows
- **THEN** they are listed in that order, not sorted by the page

#### Scenario: Nothing overdue

- **WHEN** the list is empty
- **THEN** "Nenhum título vencido." is shown

### Requirement: New order action

When the server allows it, "Novo pedido" SHALL lead to `/pedidos/novo?clienteId=<id>`. Otherwise the action SHALL be a focusable control marked unavailable that does not navigate, described by a visible reason: "Pedido indisponível: o cliente está bloqueado.", "… o cliente está inativo.", "… o cliente ainda é um prospecto." or "Pedido indisponível: o financeiro não monta pedidos.". As a fallback, for `customer-not-active` on a customer whose status is `ACTIVE`, which the server is not expected to send, the reason SHALL be the neutral "Pedido indisponível: o cliente não está ativo.".

#### Scenario: Allowed

- **WHEN** a seller or manager activates "Novo pedido" on an allowed card
- **THEN** the order builder opens for that customer

#### Scenario: Customer not active

- **WHEN** the reason is `customer-not-active`
- **THEN** the action is unavailable, activating it does nothing and the reason for the status is shown

#### Scenario: Inconsistent answer for an active customer

- **WHEN** the reason is `customer-not-active` and the status is `ACTIVE`
- **THEN** the action is unavailable and the neutral reason is shown

#### Scenario: Finance

- **WHEN** the reason is `role-cannot-order`
- **THEN** the action is unavailable and the finance reason is shown

### Requirement: Reserved risk space

The card SHALL show a "Risco de perda" section saying "Ainda não disponível.", whatever the answer holds for risk.

#### Scenario: Risk space

- **WHEN** a card is opened, with the risk empty or filled by a later backend
- **THEN** the section shows only "Ainda não disponível."

### Requirement: Card states and failures

While pending the card SHALL show "Carregando cliente…". A `404` or `400` SHALL show "Cliente não encontrado." and a link back to the search. Server or connection failures, and an answer outside the contract, SHALL show "Não foi possível carregar o cliente." with a safe reason and "Tentar novamente"; while a retry is in flight the failure and the action SHALL stay on screen as in the search. `401` and `403` SHALL behave as in the search. Server text and customer data of a refused card SHALL NOT be shown.

#### Scenario: Pending

- **WHEN** the card is being loaded
- **THEN** the pending message is shown

#### Scenario: Missing or outside the portfolio

- **WHEN** the answer is `404`, or `400` for a malformed address
- **THEN** "Cliente não encontrado." and the link back are shown, with no retry

#### Scenario: Failure with retry

- **WHEN** loading fails with a server or connection error
- **THEN** the failure message and "Tentar novamente" are shown

#### Scenario: Retry in flight

- **WHEN** the person activates "Tentar novamente" and the answer is not back
- **THEN** the failure message, the reason and the action stay on screen, the action keeps the focus and is marked unavailable, and the pending message is shown too

#### Scenario: Server text

- **WHEN** a failed answer carries a title, a detail or a message
- **THEN** none of them is shown

#### Scenario: Answer outside the contract

- **WHEN** the answer does not match the published contract
- **THEN** the failure message is shown and no partial card is drawn

#### Scenario: Session or access refused

- **WHEN** the answer is `401` or `403`
- **THEN** no customer data is shown and the session is checked again

#### Scenario: Refused on a card opened before

- **WHEN** a card that was shown before is opened again and the answer is `401` or `403`
- **THEN** the earlier values are not shown

### Requirement: Card is loaded on every opening

Each opening of a card SHALL request it again. While that request is pending, an earlier answer for the same customer SHALL NOT be shown.

#### Scenario: Open the same card again

- **WHEN** a person leaves a card and opens it again
- **THEN** a new request is made, the pending message is shown without the earlier values, and then the new values are shown

### Requirement: Keyboard, screen readers and narrow screens

The search and the card SHALL be usable by keyboard alone, have no WCAG A or AA violation reported by axe, and not scroll the page horizontally at 390 pixels.

#### Scenario: Keyboard flow

- **WHEN** a person uses only the keyboard
- **THEN** they can search, open a card, and activate "Novo pedido" or reach its reason

#### Scenario: Narrow screen and accessibility check

- **WHEN** the search and the card are shown at 390 pixels
- **THEN** the page does not scroll horizontally and axe reports no violation
