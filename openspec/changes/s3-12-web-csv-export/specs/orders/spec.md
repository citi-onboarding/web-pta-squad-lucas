## ADDED Requirements

### Requirement: Order list Excel export link

The "Meus pedidos" list SHALL offer a link named "Exportar Excel" that downloads, as an Excel (.xlsx) file, the orders selected by the customer, seller and status filters on screen. The link SHALL be an ordinary link, operated like any other link and by keyboard, with a visible focus indicator. Its address SHALL be `/api/v1/orders/mine/export` on the API address the application uses for its other requests, with the same `customerId` and `status` values the list sends when it asks for orders, each only when that filter is applied. The address SHALL NOT carry the page cursor, because the file is not paged. The link SHALL change whenever a filter changes, and SHALL be offered only while the list shows at least one order: not while the list is loading, after the first page failed, after the session was refused, or when no order matches. A role that cannot open the list SHALL NOT be offered the link.

#### Scenario: All orders are exported without filters

- **WHEN** a signed-in `SELLER` opens "Meus pedidos" with no filter and orders are shown
- **THEN** the link "Exportar Excel" is offered and its address is `/api/v1/orders/mine/export` on the API address, with neither `customerId` nor `status`

#### Scenario: The filters are exported

- **WHEN** the person selects a customer and the status "Enviado ao ERP" and the matching orders are shown
- **THEN** the address of "Exportar Excel" carries the `customerId` of that customer and `status=SENT_TO_ERP`, the same values the list request carries

#### Scenario: The link follows the filters

- **WHEN** the person changes the status filter, then changes the customer filter, then clears the filters, each time with orders shown
- **THEN** after each change the address carries exactly the filters on screen at that moment, and carries neither after they are cleared

#### Scenario: The address is the one of the filters in the screen address

- **WHEN** the person opens `/pedidos?customerId=<uuid>&status=DRAFT`
- **THEN** the address of "Exportar Excel" carries that `customerId` and `status=DRAFT`; and when the screen address holds a value that is not valid, the address of "Exportar Excel" omits it, as the list request does

#### Scenario: Further pages do not change the link

- **WHEN** the person loads more orders with "Carregar mais"
- **THEN** the address of "Exportar Excel" is the same as before and carries no cursor

#### Scenario: No link without orders to export

- **WHEN** the list is loading its first page, its first page failed, no order was created yet, or no order matches the filters
- **THEN** no link "Exportar Excel" is offered

#### Scenario: The link is a download link

- **WHEN** the link "Exportar Excel" is offered
- **THEN** it is a link, reachable with the Tab key and activated with Enter, and it asks the browser to save the answer as a file

#### Scenario: Finance gets the link with the list

- **WHEN** a `FINANCE` user opens `/pedidos`, which lists every seller's orders since s3-08
- **THEN** the link "Exportar Excel" is offered as it is to a seller and a manager

#### Scenario: The seller filter is exported

- **WHEN** a `MANAGER` or a `FINANCE` user opens `/pedidos?sellerId=<uuid>`
- **THEN** the address of "Exportar Excel" carries that `sellerId`, the same value the list request carries
