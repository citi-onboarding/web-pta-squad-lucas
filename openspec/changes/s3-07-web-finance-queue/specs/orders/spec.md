## ADDED Requirements

### Requirement: Forward a credit-blocked order to finance

When the current draft revision was refused for insufficient credit, or no refusal applies and the synchronized credit of the saved draft is insufficient, the order builder SHALL offer "Encaminhar ao financeiro". The forward dialog, as wide as the decision dialogs of the finance queue, SHALL show the customer and code, the order total and the excess, taken from the refusal when there is one and from the saved draft otherwise, and warn that the order needs finance approval to reach the ERP. It SHALL ask for a justification of 1 to 500 characters, keep the forward action disabled while the justification is blank, send the draft revision and the trimmed justification once, even on a repeated confirmation, and then open the order detail. A refusal for an inactive customer MUST NOT offer the forward. A conflict SHALL say that the order changed or can no longer be forwarded, and an unavailable credit check SHALL ask to try again later.

#### Scenario: Seller forwards the blocked order

- **WHEN** the send of the current draft is refused for insufficient credit and the seller forwards it with "Cliente paga na sexta"
- **THEN** the request carries the draft revision and that justification, and the seller lands on the order detail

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

- **WHEN** the API answers `409`
- **THEN** the builder says that the order could not be forwarded and keeps the draft

### Requirement: Show the finance decision in the order detail

The order detail SHALL show the justification sent to finance and, for a rejected order, the rejection reason, with who forwarded and when and who approved or rejected and when, taken from the status history. The history SHALL name the steps "Encaminhado ao financeiro", "Aprovado pelo financeiro" and "Recusado pelo financeiro" with who and when.

#### Scenario: Rejected order

- **WHEN** the seller opens a rejected order
- **THEN** the detail shows the status "Recusado", the justification with who forwarded it, the rejection reason with who rejected it, and the history step "Recusado pelo financeiro" with the finance user's name

#### Scenario: Approved order

- **WHEN** the seller opens an order approved and sent to the ERP
- **THEN** the history shows "Aprovado pelo financeiro" followed by the send steps and the status "Enviado ao ERP"
