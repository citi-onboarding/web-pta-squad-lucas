## ADDED Requirements

### Requirement: Order tracking access by role

`/pedidos` SHALL show the order list, and `/pedidos/:id` the order detail, to a signed-in `SELLER` or `MANAGER`. A `FINANCE` user SHALL keep the page shown at `/pedidos` before this change, and `/pedidos/:id` SHALL answer "Você não tem acesso a esta página" to `FINANCE` and `ADMIN`; neither role SHALL cause a request for the order list or an order detail. A visitor without a session SHALL be sent to sign in, as on every other page. `/pedidos/novo` and `/pedidos/:id/editar` SHALL keep opening the order builder.

#### Scenario: Seller and manager open the list

- **WHEN** a signed-in `SELLER`, and a signed-in `MANAGER`, open `/pedidos`
- **THEN** each sees the heading "Meus pedidos" and their order list

#### Scenario: Finance and admin do not reach order tracking

- **WHEN** a `FINANCE` user opens `/pedidos` and `/pedidos/<uuid>`, and an `ADMIN` user opens `/pedidos/<uuid>`
- **THEN** `/pedidos` shows the finance user the same page as before this change, every `/pedidos/<uuid>` shows "Você não tem acesso a esta página", and no order list or order detail request is sent

#### Scenario: No session

- **WHEN** a visitor without a session opens `/pedidos` or `/pedidos/<uuid>`
- **THEN** the visitor is sent to the sign-in page and no order request is sent

#### Scenario: Builder routes keep working

- **WHEN** a seller opens `/pedidos/novo?clienteId=<uuid>` and `/pedidos/<uuid>/editar`
- **THEN** the order builder opens as before this change, not the order detail

### Requirement: Order list content

The list page SHALL show the heading "Meus pedidos" and the line "Acompanhe os pedidos que você criou, do mais novo ao mais antigo." It SHALL show the orders in the order the server returned them, one row per order. Each row SHALL be a link to `/pedidos/<order id>` and SHALL show the customer name, "Cliente <customer code>", the status label, the creation date and time as `DD/MM/AAAA HH:mm` in the `America/Sao_Paulo` time zone, "Nº no ERP <number>" or "Sem número no ERP" when the order has none, and the total returned for the order in Brazilian reais.

#### Scenario: Rows of a draft and a sent order

- **WHEN** the server returns a draft for customer "Mercado Sol" (code `C0102`) created at `2026-12-05T13:30:00.000Z` with total 12345 cents and no ERP number, followed by a sent order with ERP number 4321
- **THEN** the first row shows "Mercado Sol", "Cliente C0102", "Rascunho", "05/12/2026 10:30", "Sem número no ERP" and "R$ 123,45", the second row shows "Enviado ao ERP" and "Nº no ERP 4321", and the rows keep the server order

#### Scenario: A row opens the order

- **WHEN** the user activates the row of an order, by mouse or by keyboard
- **THEN** the address becomes `/pedidos/<order id>` and the order detail opens

#### Scenario: Total shown

- **WHEN** the server returns an order whose total is the ERP total
- **THEN** the row shows that total, and the list shows no other amount for the order

### Requirement: Order status labels

Every order status SHALL be shown as written text, with color only reinforcing it: `DRAFT` "Rascunho", `SENDING` "Enviando", `SENT_TO_ERP` "Enviado ao ERP", `SEND_ERROR` "Erro de envio", `CREDIT_BLOCKED` "Crédito bloqueado", `AWAITING_FINANCE` "Aguardando financeiro", `APPROVED` "Aprovado" and `REJECTED` "Recusado". The same labels SHALL be used in the list, the status filter, the detail and the history.

#### Scenario: Every status as text

- **WHEN** the list holds one order in each of the eight statuses
- **THEN** each row shows the matching label as text, and the status filter offers the same eight labels

### Requirement: Order list filters in the address

The list SHALL offer a select labelled "Cliente", with the option "Todos os clientes", and a select labelled "Status", with the option "Todos os status" and the eight status labels, plus a "Limpar filtros" button. The chosen filters SHALL be kept in the address as `customerId` and `status`, replacing the current history entry, so that a reload, and returning from an order detail with the browser's back button, show the list with the same filters. Changing a filter SHALL start the list again from its first page with the new filters. "Limpar filtros" SHALL remove both filters. An address with a `customerId` that is not a UUID or a `status` that is not an order status SHALL be treated as having no such filter and SHALL NOT send that value. The address SHALL NOT hold the page position.

#### Scenario: Filter by status

- **WHEN** the user chooses "Enviado ao ERP" in "Status"
- **THEN** the list is requested again with `status=SENT_TO_ERP` and without a cursor, the address shows `status=SENT_TO_ERP`, and only the first page of the filtered orders is shown

#### Scenario: Filters survive a reload and the back button

- **WHEN** the user filters by a customer and a status, opens an order and returns with the browser's back button, and then reloads the page
- **THEN** both times the list shows the same filters selected and the orders of those filters

#### Scenario: Clear the filters

- **WHEN** filters are active and the user activates "Limpar filtros"
- **THEN** both selects return to "Todos os clientes" and "Todos os status", the address holds no filter, and the first page of all orders is shown

#### Scenario: Invalid filter in the address

- **WHEN** the user opens `/pedidos?status=UNKNOWN&customerId=abc`
- **THEN** the list is requested without `status` and `customerId`, and the selects show "Todos os status" and "Todos os clientes"

#### Scenario: Next page keeps the filters

- **WHEN** a filtered list has more orders and the user activates "Carregar mais"
- **THEN** the next page is requested with the same `customerId` and `status` and the returned cursor

### Requirement: Customer filter options

The "Cliente" select SHALL list each customer of the orders loaded on the page, once, sorted by name, with the customer name as the option text and the customer ID as the value sent. Options SHALL accumulate while the user stays on the list: choosing a customer, changing the status or loading more pages SHALL NOT remove an option already listed. An option SHALL stay listed however long the page stays open. Options SHALL NOT be kept across a reload of the page. The selected customer SHALL always be listed; when none of the loaded orders names it, its option SHALL read "Cliente selecionado". Below the select, the note "O menu mostra os clientes dos pedidos já carregados." SHALL be shown.

#### Scenario: Options from the loaded orders

- **WHEN** the first page holds three orders for "Mercado Sol" and one for "Atacado Bom Preço"
- **THEN** "Cliente" lists "Todos os clientes", "Atacado Bom Preço" and "Mercado Sol", each once

#### Scenario: Options do not shrink to the selected customer

- **WHEN** the list showed orders of "Mercado Sol" and "Atacado Bom Preço" and the user chooses "Mercado Sol"
- **THEN** the filtered list shows only "Mercado Sol" orders and "Cliente" still lists both customers

#### Scenario: Options kept while the page stays open

- **WHEN** a filtered list has been on screen for ten minutes after the unfiltered list was left
- **THEN** "Cliente" still lists every customer it listed before

#### Scenario: New page adds customers

- **WHEN** the user loads another page that holds an order of a customer not yet listed
- **THEN** that customer is added to "Cliente" in name order

#### Scenario: Selected customer not in the loaded orders

- **WHEN** the user reloads `/pedidos?customerId=<uuid>&status=REJECTED` and the server returns no order
- **THEN** "Cliente" shows "Cliente selecionado" as the selected option

### Requirement: Order list pages

The list SHALL show the orders of the first response and, while the last response had a next cursor, a "Carregar mais" button. Activating it SHALL request the next page with that cursor, unchanged, and SHALL append the returned orders after the ones shown, never replacing them. While the next page loads, the button SHALL be disabled and "Carregando mais pedidos…" SHALL be announced. A count SHALL be announced as "Mostrando 1 pedido" or "Mostrando N pedidos"; after the last page the count SHALL be followed by ". Não há mais pedidos.", as in "Mostrando 1 pedido. Não há mais pedidos." or "Mostrando N pedidos. Não há mais pedidos.", and the button SHALL NOT be shown. If the next page fails, the orders already shown SHALL stay, a failure SHALL be shown with "Não foi possível carregar mais pedidos.", its reason and "Tentar novamente", and retrying SHALL request the same page again.

#### Scenario: Walk through the pages

- **WHEN** the user has 45 orders and activates "Carregar mais" twice
- **THEN** the list shows 20, then 40, then 45 orders in server order without repeating any, the count reads "Mostrando 20 pedidos", "Mostrando 40 pedidos" and "Mostrando 45 pedidos. Não há mais pedidos.", and the button is gone at the end

#### Scenario: Loading more

- **WHEN** the next page is still loading
- **THEN** the loaded orders stay, "Carregando mais pedidos…" is announced, and "Carregar mais" is disabled so that a second activation sends no request

#### Scenario: Next page fails

- **WHEN** the next page fails with a server error and the user then activates "Tentar novamente"
- **THEN** the 20 loaded orders stay with the failure message, and the retry requests the same cursor and appends its orders

#### Scenario: Last page in one response

- **WHEN** the first response has 3 orders and no next cursor
- **THEN** the list shows the 3 orders, "Mostrando 3 pedidos. Não há mais pedidos." and no "Carregar mais"

### Requirement: Order list states

While the first page loads, the list SHALL announce "Carregando pedidos…". When the user has no order at all and no filter is active, it SHALL show "Você ainda não criou nenhum pedido.". When filters are active and no order matches, it SHALL show "Nenhum pedido encontrado com esses filtros." and a "Limpar filtros" button. When the first page fails, it SHALL show "Não foi possível carregar os pedidos.", the reason of the failure and "Tentar novamente"; while the retry is in flight the failure and the action SHALL stay on screen, the action SHALL stay focusable and activating it again SHALL send no second request. A refused request (`400`) SHALL show the failure without "Tentar novamente" and with "Limpar filtros". A `401` or `403` SHALL make the application check the session again and SHALL show no order, also when it is a next page that is refused: the orders already shown SHALL be removed. Server text SHALL never be displayed.

#### Scenario: First load

- **WHEN** the first page has not answered yet
- **THEN** "Carregando pedidos…" is announced and no order, empty message or count is shown

#### Scenario: No orders at all

- **WHEN** the server returns no order and no filter is active
- **THEN** the page shows "Você ainda não criou nenhum pedido." and no "Carregar mais"

#### Scenario: Filters without result

- **WHEN** a filter is active and the server returns no order
- **THEN** the page shows "Nenhum pedido encontrado com esses filtros." and a "Limpar filtros" button that removes the filters

#### Scenario: Load failure and retry

- **WHEN** the first page fails with a server error, and the user activates "Tentar novamente" twice before the retry answers, and the retry succeeds
- **THEN** the failure shows "Não foi possível carregar os pedidos." with the reason, the failure and the focused action stay while the retry is in flight, exactly one retry request is sent, and the orders replace the failure

#### Scenario: Refused request

- **WHEN** the server answers the list with `400`
- **THEN** the failure is shown without "Tentar novamente" and with "Limpar filtros"

#### Scenario: Session refused

- **WHEN** the server answers the list with `401` or `403`
- **THEN** no order is shown and the application checks the session again

#### Scenario: Next page refused for the session

- **WHEN** loaded orders are shown and the next page answers `403`
- **THEN** no order is shown any more and the application checks the session again

#### Scenario: Unexpected response

- **WHEN** the server answers the list with data that does not match the documented contract
- **THEN** the page shows the load failure with "Tentar novamente" and renders none of that data

### Requirement: Order tracking automatic retries

The list, its next pages and the detail SHALL repeat a failed request on their own at most once, and only for a transient failure: no connection, an answer that does not match the contract, or the status `408`, `429` or `500` and above. Any other refusal, such as `400`, `401`, `403` or `404`, SHALL NOT be requested again on its own. A browser that reports being offline SHALL still attempt the request, and SHALL show the failure with the connection reason instead of leaving the loading message on screen.

#### Scenario: Refusal is not repeated

- **WHEN** the list answers `400`, `401`, `403` or `404`, or an order detail answers `404`
- **THEN** that request is sent once

#### Scenario: Transient failure is repeated once

- **WHEN** the list or a detail fails with a server error on every attempt
- **THEN** the request is sent twice and then the failure is shown

#### Scenario: Transient failure that passes

- **WHEN** the first attempt of the list fails with a server error and the second succeeds
- **THEN** the orders are shown and no failure is displayed

#### Scenario: Offline browser

- **WHEN** the browser is offline and the user opens the list
- **THEN** the page shows "Não foi possível carregar os pedidos." with the connection reason and "Tentar novamente", and "Carregando pedidos…" is gone

### Requirement: Order detail content

The detail SHALL show a "Voltar aos pedidos" link to the list, the heading "Pedido <first 8 characters of the order ID>", the customer name, "Cliente <customer code>" and the status label. Its summary SHALL show "Criado em" with the creation date and time as in the list, "Número no ERP" with the number or "Sem número no ERP", and "Total do pedido" with the total returned for the order. When the saved portal total differs from that total, the summary SHALL also show "Total salvo no portal" and the sentence "O total do pedido é o valor aceito pelo ERP, que difere do total salvo no portal."; otherwise neither SHALL be shown. The items SHALL be shown in the server order in a table with the columns "Código", "Produto", "Quantidade", "Preço unitário" and "Subtotal", with the product code, product description, quantity and unit, and amounts in Brazilian reais. A draft SHALL open this detail; the detail SHALL NOT offer to edit or send the order.

#### Scenario: Detail of a sent order

- **WHEN** the user opens a sent order with ERP number 4321, total 10500 cents, saved total 10000 cents and two items
- **THEN** the detail shows "Pedido" with the first 8 characters of its ID, the customer, "Enviado ao ERP", "4321" under "Número no ERP", "R$ 105,00" as "Total do pedido", "R$ 100,00" as "Total salvo no portal", the explanatory sentence, and both items in server order with their code, description, quantity and unit, unit price and subtotal

#### Scenario: Equal totals

- **WHEN** the order's total equals its saved total
- **THEN** the summary shows only "Total do pedido" and no explanatory sentence

#### Scenario: Draft detail

- **WHEN** the user opens their draft from the list
- **THEN** the address is `/pedidos/<id>`, the detail shows "Rascunho" and "Sem número no ERP", and no editing or sending action is offered

#### Scenario: Back to the list

- **WHEN** the user activates "Voltar aos pedidos"
- **THEN** the list opens at `/pedidos`

### Requirement: Order status history

The detail SHALL show the status history as an ordered list in the server order, oldest first. Each entry SHALL show the label of its new status, its date and time as in the list, "Responsável: <actor name>", and, when the entry has a known reason code, its text: `send-started` "Envio iniciado", `erp-accepted` "Aceito pelo ERP", `order-credit-blocked` "Bloqueado pelo crédito", `order-price-changed` "Preços alterados no ERP", `order-items-invalid` "Itens recusados", `order-erp-refused` "Recusado pelo ERP", `order-send-unavailable` "ERP indisponível" and `order-send-uncertain` "Envio não confirmado pelo ERP". An unknown reason code SHALL NOT be displayed. An order without history SHALL show "Este pedido ainda não tem histórico de status.".

#### Scenario: History from creation to acceptance

- **WHEN** the history has the creation as "Rascunho" by "Ana Souza" without reason, then "Enviando" with `send-started` and "Enviado ao ERP" with `erp-accepted`, both by "Ana Souza"
- **THEN** the ordered list shows three entries in that order, each with its label, date and time and "Responsável: Ana Souza", the second with "Envio iniciado" and the third with "Aceito pelo ERP"

#### Scenario: Unknown reason

- **WHEN** an entry carries a reason code the screen does not know
- **THEN** the entry shows its status, date and time and actor, and no reason text

#### Scenario: Empty history

- **WHEN** the order has no history entry
- **THEN** the detail shows "Este pedido ainda não tem histórico de status." and still shows its summary and items

### Requirement: Order detail states and unavailable order

While the detail loads, it SHALL announce "Carregando pedido…". A `404` SHALL show "Este pedido está indisponível ou você não tem acesso a ele." and a "Voltar aos pedidos" link, identical for a missing order and an order of another user, and no order data. An `:id` that is not a UUID SHALL show the same unavailable screen without sending a request. Any other failure SHALL show "Não foi possível carregar o pedido.", the reason of the failure and "Tentar novamente", with the same retry rules as the list. As in the list, a refused request (`400`) SHALL show "Não foi possível carregar o pedido." without "Tentar novamente". A `401` or `403` SHALL make the application check the session again and SHALL show no order data. When an order already shown is read again, only `401`, `403` and `404` SHALL remove it: after any other failure, a server error or no connection included, the order SHALL stay on screen without a notice. A missing order that is read again SHALL keep the unavailable screen while the request is in flight.

#### Scenario: Loading the detail

- **WHEN** the detail has not answered yet
- **THEN** "Carregando pedido…" is announced

#### Scenario: Missing order and order of another user

- **WHEN** the server answers `404` for a random UUID, and `404` for an order created by another user
- **THEN** both pages show "Este pedido está indisponível ou você não tem acesso a ele." and "Voltar aos pedidos", with the same content and no order data

#### Scenario: Malformed order ID

- **WHEN** the user opens `/pedidos/abc`
- **THEN** the unavailable screen is shown and no order request is sent

#### Scenario: Refused detail request

- **WHEN** the server answers the detail with `400`
- **THEN** "Não foi possível carregar o pedido." is shown without "Tentar novamente", and the request is sent once

#### Scenario: Loaded order refused when read again

- **WHEN** an order on screen is read again and the server answers `403` or `404`
- **THEN** no order data stays on screen

#### Scenario: Loaded order kept after another failure

- **WHEN** an order on screen is read again and fails with a server error, or without a connection
- **THEN** the order stays on screen and no failure notice is shown

#### Scenario: Missing order read again

- **WHEN** the unavailable screen of a `404` is shown and the order is read again
- **THEN** the unavailable screen stays, and the load failure is never shown

#### Scenario: Detail load failure

- **WHEN** the detail fails with a server error and the retry succeeds
- **THEN** the page shows "Não foi possível carregar o pedido." with the reason and "Tentar novamente", and after the retry it shows the order

### Requirement: Order tracking accessibility and layout

The list and detail SHALL be usable by keyboard and screen reader: rows, "Voltar aos pedidos" and the unavailable screen's return are links; "Carregar mais", "Limpar filtros" and "Tentar novamente" are buttons; both selects have visible labels; the order count, "Carregando pedidos…", "Carregando mais pedidos…" and "Carregando pedido…" are announced as status; failures are announced as alerts; the history is an ordered list; no focus is moved by script. At a width of 375 px the page SHALL NOT scroll horizontally: list rows SHALL stack their content, and the items table SHALL scroll horizontally inside its own focusable, labelled region. Both pages SHALL pass an automated accessibility check with no violations.

#### Scenario: Keyboard use of the list

- **WHEN** a keyboard user tabs through the list page
- **THEN** focus reaches "Cliente", "Status", "Limpar filtros", each order link and "Carregar mais" in reading order, and Enter on an order link opens its detail

#### Scenario: Phone width

- **WHEN** the list and a detail with five items are shown at 375 px wide
- **THEN** the page has no horizontal scroll, each row shows all its fields stacked, and the items table scrolls inside its own region that can be focused and is named "Itens do pedido"

#### Scenario: Automated accessibility check

- **WHEN** the list, the list with a failure, the detail and the unavailable screen are checked with axe
- **THEN** no violation is reported
