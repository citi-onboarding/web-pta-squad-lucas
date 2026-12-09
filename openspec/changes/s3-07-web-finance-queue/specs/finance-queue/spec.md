## Purpose

Gives finance one page to review the orders that exceed the customer's credit and to approve or reject each one, with the reason recorded for the seller.

## ADDED Requirements

### Requirement: List the orders waiting for finance

The finance queue page SHALL list every order the API returns, in the returned order, showing the customer name and ERP code, the seller name (or "Sem vendedor"), the order total, the available credit, the excess, the justification, and who forwarded it and when (date and time in Recife). An empty queue SHALL show "Nenhum pedido aguardando o financeiro". A failure SHALL show a retry action, and a refused session SHALL follow the app's session handling.

#### Scenario: Finance opens the queue

- **WHEN** a finance user opens `/financeiro/fila` and two orders wait
- **THEN** the page lists both orders with customer, seller, total, available credit, excess and justification formatted in reais

#### Scenario: Nothing waits

- **WHEN** the queue is empty
- **THEN** the page shows "Nenhum pedido aguardando o financeiro"

#### Scenario: The queue cannot be read

- **WHEN** the queue request fails
- **THEN** the page explains the failure and offers "Tentar novamente"

### Requirement: Approve an order

Each queue entry SHALL offer "Aprovar". Approving SHALL ask for confirmation, send the approval once, show the result, and refresh the queue. A result in `SENT_TO_ERP` SHALL show the ERP order number; a result that did not reach the ERP SHALL say the order was approved and that the seller can follow up in My orders. A conflict SHALL say the order was already decided and refresh the queue.

#### Scenario: Approval sent to the ERP

- **WHEN** finance confirms the approval and the API answers `SENT_TO_ERP` with number 70001
- **THEN** the page says the order was approved and sent to the ERP with number 70001 and the order leaves the list

#### Scenario: Approval that did not reach the ERP

- **WHEN** the API answers `SEND_ERROR`
- **THEN** the page says the order was approved but the ERP did not receive it yet

#### Scenario: Order already decided

- **WHEN** the API answers `409` with `order-not-awaiting-finance`
- **THEN** the page says the order was already decided and refreshes the list

### Requirement: Reject an order with a reason

Each queue entry SHALL offer "Recusar", which asks for a reason of 1 to 500 characters. The reject action MUST stay disabled while the reason is blank. Rejecting SHALL send the trimmed reason once, confirm the rejection, and refresh the queue.

#### Scenario: Finance rejects with a reason

- **WHEN** finance writes "Cliente com títulos vencidos" and confirms the rejection
- **THEN** the request carries that reason, the page confirms the rejection and the order leaves the list

#### Scenario: Blank reason

- **WHEN** the reason is blank
- **THEN** the reject action is disabled and no request is sent
