## ADDED Requirements

### Requirement: Forward a credit-blocked order to finance

When the current draft revision was refused for insufficient credit, or no refusal applies and the synchronized credit of the saved draft is insufficient, the order builder SHALL offer "Encaminhar ao financeiro". The forward dialog, as wide as the decision dialogs of the finance queue, SHALL show the customer and code, the order total and the excess, taken from the refusal when there is one and from the saved draft otherwise, and warn that the order needs finance approval to reach the ERP. It SHALL ask for a justification of 1 to 500 characters, keep the forward action disabled while the justification is blank, send the draft revision and the trimmed justification once, even on a repeated confirmation, and then open the order detail. A seller or a manager MAY forward. A successful forward SHALL re-read the draft and its send, so the builder no longer offers the forward for that order. A refusal for an inactive customer MUST NOT offer the forward. When the ERP prices of the draft changed and wait for the seller's confirmation, the dialog SHALL list each changed item with its previous and new price and say that forwarding confirms the new prices, and the request SHALL carry that price confirmation. While the request is open the dialog MUST NOT close, by its cancel action or by Escape. The request SHALL wait as long as a send to the ERP, because the server may check the current credit in the ERP. An unavailable credit check SHALL ask to try again later. A changed draft (`order-draft-changed`) or new prices (`order-price-changed`) SHALL re-read the draft and say what to review before forwarding. A forward the server refuses (`order-not-forwardable`), or a request whose result is unknown (timeout or network failure), SHALL re-read the order: when it is no longer a draft the seller lands on the order detail, otherwise the builder says why it could not be forwarded and keeps the refreshed draft. A refused session SHALL follow the app's session handling.

#### Scenario: Seller forwards the blocked order

- **WHEN** the send of the current draft is refused for insufficient credit and the seller forwards it with "Cliente paga na sexta"
- **THEN** the request carries the draft revision and that justification, and the seller lands on the order detail

#### Scenario: Manager forwards the blocked order

- **WHEN** a manager forwards the blocked draft with "Cliente paga na sexta"
- **THEN** the request carries the draft revision and that justification, and the manager lands on the order detail

#### Scenario: The draft is read again after the forward

- **WHEN** the forward succeeds
- **THEN** the draft and its send are read again before the order detail opens

#### Scenario: The dialog shows what finance will judge

- **WHEN** the seller opens the forward dialog of a draft refused for a total of R$ 15,00 against R$ 9,00 of available credit
- **THEN** the dialog names the customer and shows the total R$ 15,00 and the excess R$ 6,00, and leaves the available credit to the order summary

#### Scenario: Blocked by the synchronized credit

- **WHEN** the saved draft has no send refusal and its synchronized credit decision is insufficient
- **THEN** the builder offers "Encaminhar ao financeiro" while "Enviar ao ERP" stays disabled

#### Scenario: Credit check unavailable

- **WHEN** the API answers `503` to the forward
- **THEN** the builder says that the current credit could not be checked and keeps the draft

#### Scenario: Inactive customer

- **WHEN** the send is refused because the customer is not active
- **THEN** the builder does not offer "Encaminhar ao financeiro"

#### Scenario: Blank justification

- **WHEN** the justification is blank
- **THEN** the forward action is disabled and no request is sent

#### Scenario: Forward refused

- **WHEN** the API answers `409` with `order-not-forwardable` and the order is still a draft
- **THEN** the builder re-reads the draft, says that the order can no longer be forwarded, and keeps the draft

#### Scenario: Result unknown but the order was forwarded

- **WHEN** the forward request times out and the order is no longer a draft when it is read again
- **THEN** the seller lands on the order detail

#### Scenario: The draft changed

- **WHEN** the API answers `409` with `order-draft-changed`
- **THEN** the builder re-reads the draft and asks the seller to review it before forwarding

#### Scenario: New prices are confirmed by the forward

- **WHEN** the draft waits for the confirmation of new ERP prices and the seller opens the forward dialog
- **THEN** the dialog lists the changed items with the previous and the new price, and the forward request carries the price confirmation

#### Scenario: The dialog stays open while forwarding

- **WHEN** the seller confirms the forward and the API has not answered yet
- **THEN** the cancel action is disabled and Escape does not close the dialog

#### Scenario: Session refused

- **WHEN** the API answers `401` to the forward
- **THEN** the app follows its session handling

### Requirement: Show the finance decision in the order detail

The order detail SHALL show the justification sent to finance and, for a rejected order, the rejection reason, with who forwarded and when and who approved or rejected and when, taken from the status history. The history SHALL name the steps "Encaminhado ao financeiro", "Aprovado pelo financeiro" and "Recusado pelo financeiro" with who and when.

#### Scenario: Rejected order

- **WHEN** the seller opens a rejected order
- **THEN** the detail shows the status "Recusado", the justification with who forwarded it, the rejection reason with who rejected it, and the history step "Recusado pelo financeiro" with the finance user's name

#### Scenario: Approved order

- **WHEN** the seller opens an order approved and sent to the ERP
- **THEN** the history shows "Aprovado pelo financeiro" followed by the send steps and the status "Enviado ao ERP"

### Requirement: Finance resends an approved order

When the send status says the order is approved by finance and its send stopped (next action `retry-send` or `reconcile`), the seller's send screen MUST NOT offer "Tentar de novo" and SHALL say "Pedido aprovado pelo financeiro. O financeiro vai tentar o envio de novo." A send status without that indication SHALL be read as not approved. When a seller's retry from an outdated screen answers `409` with `order-finance-resend`, the screen SHALL read the send status again and show the same message.

#### Scenario: Approved order with a send error

- **WHEN** the seller opens an order in `SEND_ERROR` whose send status says it is approved by finance
- **THEN** the screen shows the send error with "Pedido aprovado pelo financeiro. O financeiro vai tentar o envio de novo." and no "Tentar de novo"

#### Scenario: Retry from an outdated screen

- **WHEN** the seller clicks "Tentar de novo" and the API answers `409` with `order-finance-resend`
- **THEN** the screen reads the send status again and shows that finance resends the order

#### Scenario: Order sent by the seller

- **WHEN** the seller opens an order in `SEND_ERROR` that finance did not approve
- **THEN** the screen keeps offering "Tentar de novo"
