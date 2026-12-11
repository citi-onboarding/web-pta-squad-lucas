## Purpose

Gives finance one page to review the orders that exceed the customer's credit and to approve or reject each one, with the reason recorded for the seller.

## ADDED Requirements

### Requirement: List the orders waiting for finance

The finance queue page SHALL be an analysis workspace: the queue of waiting orders beside the detail of the selected one, stacked with the queue first on narrow screens. The queue SHALL list every order the API returns, in the returned order, each with the customer name and ERP code, the seller name (or "Sem vendedor"), the order total, the excess and when it was forwarded (date and time in Recife). The first order SHALL be selected at the start, and again whenever the selected one leaves the queue. The detail SHALL show the customer name and code, the seller, who forwarded it and when, the order total, the available limit, the excess, a bar with the part of the order within the limit and the part above it (only when both amounts are known), and the seller's justification. An empty queue SHALL show "Nenhum pedido aguardando o financeiro". A failure SHALL show a retry action, and a refused session SHALL follow the app's session handling. A forward date that is not a valid date and time with offset SHALL be treated as an invalid answer, like any other contract failure. The queue also lists the orders finance approved that did not reach the ERP: such an entry SHALL show the label "Erro de envio", or "Enviando ao ERP" while the API reports a send in progress, and its detail SHALL say that the order was approved and is not yet in the ERP instead of offering "Aprovar" and "Recusar". An entry without a status SHALL be read as waiting for a decision.

#### Scenario: Finance opens the queue

- **WHEN** a finance user opens `/financeiro/fila` and two orders wait
- **THEN** both orders are listed with customer, seller, total and excess in reais, and the detail shows the first one with its justification and available limit

#### Scenario: Finance selects another order

- **WHEN** finance clicks the second order in the queue
- **THEN** it is marked as current and the detail shows it

#### Scenario: Next order after a decision

- **WHEN** finance rejects the selected order
- **THEN** the detail shows the next waiting order

#### Scenario: Approved order with a send error in the queue

- **WHEN** the queue returns an order in `SEND_ERROR` with the next action `retry-send`
- **THEN** the entry shows "Erro de envio", and its detail offers "Tentar de novo" and neither "Aprovar" nor "Recusar"

#### Scenario: Approved order still being sent

- **WHEN** the queue returns an approved order with the next action `wait`
- **THEN** the entry shows "Enviando ao ERP" and its detail offers no action

#### Scenario: Nothing waits

- **WHEN** the queue is empty
- **THEN** the page shows "Nenhum pedido aguardando o financeiro"

#### Scenario: Session refused while reading the queue

- **WHEN** the queue request answers `401`
- **THEN** the app follows its session handling

#### Scenario: The queue cannot be read

- **WHEN** the queue request fails
- **THEN** the page explains the failure and offers "Tentar novamente"

### Requirement: Approve an order

Each queue entry SHALL offer "Aprovar". Approving SHALL ask for confirmation in a compact "Aprovar pedido" dialog with the customer, code and seller, the order total, the excess and a warning that approving authorizes the order above the available credit. Confirming SHALL send the approval once and, like the seller's send, replace the queue with the ERP send screen: "Enviando ao ERP" while the request is open, then "Pedido registrado com sucesso" with the ERP order number for `SENT_TO_ERP`, "Envio recusado pelo ERP" saying the order went back to the seller as a draft for `DRAFT`, or "Resultado ainda não confirmado" saying the order was approved but the ERP did not receive it yet and finance can try again; when the answer's next action is `retry-send` or `reconcile`, the screen SHALL also offer "Tentar de novo". "Voltar à fila" SHALL return to the refreshed queue. A conflict SHALL keep the queue, say the order was already decided and refresh it. Because the server records the approval before it calls the ERP, an approval without an answer (timeout or network failure) or answered with a server failure SHALL say "Não foi possível confirmar a aprovação agora. A fila foi atualizada; confira o pedido antes de tentar de novo." and refresh the queue. Every decision, answered or not, SHALL also refresh the cached orders of My orders and the order detail, so they show the new status without waiting for the cache to expire.

#### Scenario: The send is open

- **WHEN** finance confirms the approval and the API has not answered yet
- **THEN** the page shows the ERP send screen with "Enviando ao ERP"

#### Scenario: Approval sent to the ERP

- **WHEN** finance confirms the approval and the API answers `SENT_TO_ERP` with number 70001
- **THEN** the send screen shows "Pedido registrado com sucesso" with number 70001, and after "Voltar à fila" the order is no longer listed

#### Scenario: Approval refused by the ERP

- **WHEN** the API answers the approval with `DRAFT`
- **THEN** the send screen shows "Envio recusado pelo ERP" and says the order went back to the seller as a draft

#### Scenario: Approval confirmed twice

- **WHEN** finance confirms the approval twice before the API answers
- **THEN** a single approval request is sent

#### Scenario: Approval that did not reach the ERP

- **WHEN** the API answers `SEND_ERROR`
- **THEN** the send screen says the order was approved but the ERP did not receive it yet, does not send finance to the seller, and offers "Tentar de novo"

#### Scenario: Order already decided

- **WHEN** the API answers `409` with `order-not-awaiting-finance`
- **THEN** the page says the order was already decided and refreshes the list

#### Scenario: Approval without a confirmed answer

- **WHEN** the approval request fails by network, timeout or a server failure
- **THEN** the page says "Não foi possível confirmar a aprovação agora. A fila foi atualizada; confira o pedido antes de tentar de novo." and reads the queue again

#### Scenario: The order detail after a decision

- **WHEN** finance opened the order detail, approves the order in the queue and opens the detail again
- **THEN** the detail is read again and shows the new status

### Requirement: Finance resends an approved order

"Tentar de novo" on an approved entry, or on the send screen of an approval that did not reach the ERP, SHALL send the approval of that order again, once, without a confirmation dialog, and show the same ERP send screen with the answer. A conflict SHALL say the order changed, keep the queue and refresh it.

#### Scenario: Finance retries the send

- **WHEN** finance clicks "Tentar de novo" on an approved order in `SEND_ERROR` and the API answers `SENT_TO_ERP` with number 70002
- **THEN** a single approval request is sent and the send screen shows "Pedido registrado com sucesso" with number 70002

#### Scenario: Retry from the send screen

- **WHEN** the approval answered `SEND_ERROR` with the next action `retry-send` and finance clicks "Tentar de novo" on the send screen
- **THEN** the approval is sent again and the screen shows "Enviando ao ERP" until the answer

#### Scenario: The order changed before the retry

- **WHEN** the retry answers `409` with `order-not-awaiting-finance`
- **THEN** the page keeps the queue, says the order changed, and refreshes the list

### Requirement: Reject an order with a reason

Each queue entry SHALL offer "Recusar", which asks, in a "Recusar pedido" dialog of the same width with the same customer, total and excess, for a reason of 1 to 500 characters, telling that the seller can read it in My orders. The reject action MUST stay disabled while the reason is blank. While the request is open the dialog MUST NOT close, by its cancel action or by Escape. Rejecting SHALL send the trimmed reason once, even on a repeated confirmation, confirm the rejection saying that the seller (by name, or "O vendedor" when the order has no seller) will read the reason in My orders, and refresh the queue. A conflict SHALL close the dialog, say the order was already decided and refresh the queue. Any other failure SHALL keep the dialog open with the typed reason, say in it that the decision could not be recorded, and accept another try.

#### Scenario: Finance rejects with a reason

- **WHEN** finance writes "Cliente com títulos vencidos" and confirms the rejection of an order of the seller Ana Souza
- **THEN** the request carries that reason, the page says "Pedido recusado. Ana Souza verá o motivo em Meus pedidos." and the order leaves the list

#### Scenario: The rejection dialog stays open while rejecting

- **WHEN** finance confirms the rejection and the API has not answered yet
- **THEN** the cancel action is disabled and Escape does not close the dialog

#### Scenario: Rejection of an order already decided

- **WHEN** the API answers `409` with `order-not-awaiting-finance` to the rejection
- **THEN** the dialog closes, the page says the order was already decided and refreshes the list

#### Scenario: Rejection that fails

- **WHEN** the API answers the rejection with `503`
- **THEN** the dialog stays open with the reason, shows "Não foi possível registrar a decisão. Tente de novo." as an alert, and confirming again sends the rejection again

#### Scenario: Blank reason

- **WHEN** the reason is blank
- **THEN** the reject action is disabled and no request is sent

#### Scenario: The decision dialogs show what is decided

- **WHEN** finance opens the approval or the rejection of Mercado Sol
- **THEN** the dialog shows the code C0102, the seller, the total R$ 20.000,00 and the excess R$ 5.000,00, and leaves the available credit and the justification to the analysis panel
