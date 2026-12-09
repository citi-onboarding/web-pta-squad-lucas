## MODIFIED Requirements

### Requirement: Order list content

The list page SHALL show the heading "Meus pedidos" and the line "Acompanhe os pedidos que você criou, do mais novo ao mais antigo." on the page background, followed by one block titled "Pedidos". Once the last page is loaded, the block title SHALL be accompanied by "1 pedido" or "N pedidos", the number of orders shown; while more pages exist it SHALL show no number. The orders SHALL be shown in the order the server returned them, as the rows of a table with the column headers "Pedido", "Cliente", "Criado em", "Status", "Nº no ERP" and "Total". Each row SHALL show the link "Pedido <first 8 characters of the order ID>" to `/pedidos/<order id>`, the customer name with the customer code below it, the creation date and time as `DD/MM/AAAA HH:mm` in the `America/Sao_Paulo` time zone, the status label, the ERP number or, when the order has none, a dash read by assistive technology as "Sem número no ERP", and the total returned for the order in Brazilian reais. Activating the link, or clicking anywhere else on the row, SHALL open the order.

#### Scenario: Rows of a draft and a sent order

- **WHEN** the server returns a draft with ID starting `2bdf9459` for customer "Mercado Sol" (code `C0102`) created at `2026-12-05T13:30:00.000Z` with total 12345 cents and no ERP number, followed by a sent order with ERP number 4321
- **THEN** the first row shows "Pedido 2bdf9459", "Mercado Sol", "C0102", "05/12/2026 10:30", "Rascunho", "—" named "Sem número no ERP" and "R$ 123,45", the second row shows "Enviado ao ERP" and "4321", and the rows keep the server order

#### Scenario: Column headers

- **WHEN** the list shows at least one order
- **THEN** the table has the column headers "Pedido", "Cliente", "Criado em", "Status", "Nº no ERP" and "Total", in that order

#### Scenario: Count in the block title

- **WHEN** the server returns 3 orders and no next cursor, and later a list of 20 orders with a next cursor
- **THEN** the block "Pedidos" shows "3 pedidos" for the first list and no number for the second

#### Scenario: A row opens the order

- **WHEN** the user activates the link of an order by keyboard, or clicks the row outside the link
- **THEN** the address becomes `/pedidos/<order id>` and the order detail opens

#### Scenario: Total shown

- **WHEN** the server returns an order whose total is the ERP total
- **THEN** the row shows that total, and the list shows no other amount for the order

### Requirement: Order list filters in the address

The list block SHALL offer a select named "Cliente", with the option "Todos os clientes", and a select named "Status", with the option "Todos os status" and the eight status labels. While at least one filter is active, a "Limpar filtros" button SHALL be offered beside them; without an active filter it SHALL NOT be shown. The chosen filters SHALL be kept in the address as `customerId` and `status`, replacing the current history entry, so that a reload, and returning from an order detail with the browser's back button, show the list with the same filters. Changing a filter SHALL start the list again from its first page with the new filters. "Limpar filtros" SHALL remove both filters. An address with a `customerId` that is not a UUID or a `status` that is not an order status SHALL be treated as having no such filter and SHALL NOT send that value. The address SHALL NOT hold the page position.

#### Scenario: Filter by status

- **WHEN** the user chooses "Enviado ao ERP" in "Status"
- **THEN** the list is requested again with `status=SENT_TO_ERP` and without a cursor, the address shows `status=SENT_TO_ERP`, and only the first page of the filtered orders is shown

#### Scenario: Filters survive a reload and the back button

- **WHEN** the user filters by a customer and a status, opens an order and returns with the browser's back button, and then reloads the page
- **THEN** both times the list shows the same filters selected and the orders of those filters

#### Scenario: Clear the filters

- **WHEN** filters are active and the user activates "Limpar filtros"
- **THEN** both selects return to "Todos os clientes" and "Todos os status", the address holds no filter, the first page of all orders is shown, and "Limpar filtros" is no longer offered

#### Scenario: No clear action without filters

- **WHEN** the list is shown without `customerId` and `status`
- **THEN** no "Limpar filtros" button is shown

#### Scenario: Invalid filter in the address

- **WHEN** the user opens `/pedidos?status=UNKNOWN&customerId=abc`
- **THEN** the list is requested without `status` and `customerId`, the selects show "Todos os status" and "Todos os clientes", and no "Limpar filtros" button is shown

#### Scenario: Next page keeps the filters

- **WHEN** a filtered list has more orders and the user activates "Carregar mais"
- **THEN** the next page is requested with the same `customerId` and `status` and the returned cursor

### Requirement: Order list states

While the first page loads, the list SHALL announce "Carregando pedidos…". When the user has no order at all and no filter is active, it SHALL show "Você ainda não criou nenhum pedido." followed by "Os pedidos montados na ficha do cliente aparecem aqui.". When filters are active and no order matches, it SHALL show "Nenhum pedido encontrado com esses filtros." and a "Limpar filtros" button. When the first page fails, it SHALL show "Não foi possível carregar os pedidos.", the reason of the failure and "Tentar novamente"; while the retry is in flight the failure and the action SHALL stay on screen, the action SHALL stay focusable and activating it again SHALL send no second request. A refused request (`400`) SHALL show the failure without "Tentar novamente"; with a filter active, "Limpar filtros" SHALL stay offered. A `401` or `403` SHALL make the application check the session again and SHALL show no order, also when it is a next page that is refused: the orders already shown SHALL be removed. Server text SHALL never be displayed.

#### Scenario: First load

- **WHEN** the first page has not answered yet
- **THEN** "Carregando pedidos…" is announced and no order, empty message or count is shown

#### Scenario: No orders at all

- **WHEN** the server returns no order and no filter is active
- **THEN** the page shows "Você ainda não criou nenhum pedido." and "Os pedidos montados na ficha do cliente aparecem aqui.", and no "Carregar mais"

#### Scenario: Filters without result

- **WHEN** a filter is active and the server returns no order
- **THEN** the page shows "Nenhum pedido encontrado com esses filtros." and a "Limpar filtros" button that removes the filters

#### Scenario: Load failure and retry

- **WHEN** the first page fails with a server error, and the user activates "Tentar novamente" twice before the retry answers, and the retry succeeds
- **THEN** the failure shows "Não foi possível carregar os pedidos." with the reason, the failure and the focused action stay while the retry is in flight, exactly one retry request is sent, and the orders replace the failure

#### Scenario: Refused request

- **WHEN** a filter is active and the server answers the list with `400`
- **THEN** the failure is shown without "Tentar novamente" and "Limpar filtros" is offered

#### Scenario: Session refused

- **WHEN** the server answers the list with `401` or `403`
- **THEN** no order is shown and the application checks the session again

#### Scenario: Next page refused for the session

- **WHEN** loaded orders are shown and the next page answers `403`
- **THEN** no order is shown any more and the application checks the session again

#### Scenario: Unexpected response

- **WHEN** the server answers the list with data that does not match the documented contract
- **THEN** the page shows the load failure with "Tentar novamente" and renders none of that data

### Requirement: Order detail content

The detail SHALL show a "Voltar aos pedidos" link to the list, the heading "Pedido <first 8 characters of the order ID>" with the status label beside it, and the line "<customer name> · <customer code>". Its summary SHALL show three indicators: "Criado em" with the creation date as `DD/MM/AAAA` and, below it, "às HH:mm", both in the `America/Sao_Paulo` time zone; "Número no ERP" with the number, or "—" with "Sem número no ERP" below it; and "Total do pedido" with the total returned for the order. When the saved portal total differs from that total, the "Total do pedido" indicator SHALL show "Total salvo no portal: <saved total>" below the amount and the summary SHALL be followed by the sentence "O total do pedido é o valor aceito pelo ERP, que difere do total salvo no portal."; otherwise neither SHALL be shown. The items SHALL be shown in a block titled "Itens" with "1 item" or "N itens", in the server order, in a table with the columns "Código", "Produto", "Quantidade", "Preço unitário" and "Subtotal", with the product code, product description, quantity and unit, and amounts in Brazilian reais. The table SHALL end with a total row holding the saved portal total, labelled "Total do pedido" when the totals are equal and "Total salvo no portal" when they differ. A draft SHALL open this detail; the detail SHALL NOT offer to edit or send the order.

#### Scenario: Detail of a sent order

- **WHEN** the user opens a sent order with ERP number 4321 created at `2026-12-05T13:30:00.000Z`, total 10500 cents, saved total 10000 cents and two items
- **THEN** the detail shows "Pedido" with the first 8 characters of its ID, the customer name and code, "Enviado ao ERP", "05/12/2026" and "às 10:30" under "Criado em", "4321" under "Número no ERP", "R$ 105,00" as "Total do pedido" with "Total salvo no portal: R$ 100,00", the explanatory sentence, the block "Itens" with "2 itens", both items in server order with their code, description, quantity and unit, unit price and subtotal, and the total row "Total salvo no portal" with "R$ 100,00"

#### Scenario: Equal totals

- **WHEN** the order's total equals its saved total
- **THEN** the summary shows only "Total do pedido", with no "Total salvo no portal" and no explanatory sentence, and the total row reads "Total do pedido" with the same amount

#### Scenario: Draft detail

- **WHEN** the user opens their draft from the list
- **THEN** the address is `/pedidos/<id>`, the detail shows "Rascunho", "—" and "Sem número no ERP", and no editing or sending action is offered

#### Scenario: Back to the list

- **WHEN** the user activates "Voltar aos pedidos"
- **THEN** the list opens at `/pedidos`

### Requirement: Order tracking accessibility and layout

The list and detail SHALL be usable by keyboard and screen reader: each order's link, "Voltar aos pedidos" and the unavailable screen's return are links; "Carregar mais", "Limpar filtros" and "Tentar novamente" are buttons; the "Cliente" and "Status" selects have those accessible names; the list is a table with column headers; the order count, "Carregando pedidos…", "Carregando mais pedidos…" and "Carregando pedido…" are announced as status; failures are announced as alerts; the history is an ordered list; no focus is moved by script. Every status SHALL be written as text, with its colored mark only repeating it. At a width of 375 px the page SHALL NOT scroll horizontally: the orders table SHALL scroll horizontally inside its own focusable region named "Tabela de pedidos", and the items table inside its own focusable region named "Itens do pedido". Both pages SHALL pass an automated accessibility check with no violations, in the light and the dark theme.

#### Scenario: Keyboard use of the list

- **WHEN** a keyboard user tabs through a filtered list page with more orders to load
- **THEN** focus reaches "Cliente", "Status", "Limpar filtros", the orders table region, each order link and "Carregar mais" in reading order, and Enter on an order link opens its detail

#### Scenario: Phone width

- **WHEN** the list and a detail with five items are shown at 375 px wide
- **THEN** the page has no horizontal scroll, the orders table scrolls inside its own region that can be focused and is named "Tabela de pedidos", and the items table scrolls inside its own region that can be focused and is named "Itens do pedido"

#### Scenario: Automated accessibility check

- **WHEN** the list, the list with a failure, the detail and the unavailable screen are checked with axe in the light and the dark theme
- **THEN** no violation is reported
