## MODIFIED Requirements

### Requirement: Save changes and show the credit comparison

The builder SHALL save valid changes automatically and show whether a change is saved or needs another attempt. It SHALL show the saved unit price and the current subtotal, total and available credit in reais, except where a current ERP amount block replaces the available credit. It SHALL present the backend's credit decision for the saved draft using visible and accessible text, for sellers and managers and for drafts with or without an assigned seller. An allowed decision SHALL show “Crédito liberado”. A customer status block SHALL explain the customer's status as the reason. An insufficient credit decision SHALL show the total, available credit and amount over the limit in reais. The decision SHALL update when a save succeeds or a draft is reopened, and a credit block SHALL leave valid edits saveable. A save conflict or failure SHALL be shown to the user. A save refused because a product is missing or inactive SHALL be explained as such, without displaying server text. The builder SHALL work at 390 px without horizontal scrolling. The builder SHALL offer the send action as defined by the current credit check requirement.

#### Scenario: Reopen a saved draft

- **WHEN** an authorized actor makes a valid change, sees it saved, leaves the page and reopens its URL
- **THEN** the draft displays the saved quantities, prices, total and latest credit decision returned by the server

#### Scenario: Show credit release for an eligible draft

- **WHEN** a draft opens with an allowed credit decision, including when the total equals the available credit
- **THEN** the editor shows “Crédito liberado” beside the order amounts and, when the draft has items, offers “Enviar ao ERP”

#### Scenario: Cross the available credit

- **WHEN** a valid quantity change results in an insufficient credit decision and the seller then saves a quantity that fits the available credit
- **THEN** the blocked response shows the saved total, available credit and excess in reais, both saves succeed and the updated draft shows “Crédito liberado”

#### Scenario: Show a block based on customer status

- **WHEN** the server returns a customer status block for an existing draft, including when the total also exceeds available credit
- **THEN** the editor explains that the customer is not active and shows the status as the blocking reason while keeping the existing draft saveable

#### Scenario: Manager sees the credit decision

- **WHEN** a manager opens and saves an unassigned draft or a seller's draft
- **THEN** the editor shows the decision returned for that saved draft, as for a seller, and keeps valid edits saveable

#### Scenario: Save fails

- **WHEN** an item save fails while an authorized actor is editing
- **THEN** the editor shows the failure, keeps the pending edit visible and offers to retry when the failure is transient

#### Scenario: Save refused for an inactive product

- **WHEN** an item save is refused because a product of the draft is missing or inactive
- **THEN** the editor explains that an inactive product must be removed, keeps the pending edit visible and does not offer to retry the same items

#### Scenario: Credit decision is missing or malformed

- **WHEN** a draft read or item save receives a response with a missing or invalid credit decision
- **THEN** the editor handles the response as a failed operation and does not display a decision based on that response

#### Scenario: Use the builder on a narrow screen

- **WHEN** the builder opens at 390 px
- **THEN** the product search, item controls, credit decision and amounts are readable and usable without horizontal page scrolling

## ADDED Requirements

### Requirement: Check the current credit before sending

The builder SHALL offer “Enviar ao ERP” only while the draft has items, the saved decision is allowed and no change is pending or failed. Activating it SHALL check the draft's credit against the current ERP data. While checking, the builder SHALL say so and SHALL NOT start another check. The result SHALL be announced. A block SHALL replace the release and the send action with its reason. While an amount block from the ERP is shown, the builder SHALL NOT show the synchronized available credit. A confirmed credit SHALL show “Crédito confirmado no ERP. O envio do pedido ainda não está disponível.”. The builder SHALL NOT state that the order was sent. A result SHALL stop applying when the draft changes.

#### Scenario: Credit confirmed

- **WHEN** the current check allows the draft
- **THEN** the builder SHALL show that the credit is confirmed and sending is not yet available

#### Scenario: Blocked by the current limit

- **WHEN** the current check finds insufficient credit
- **THEN** the builder SHALL show the available limit, the total and the excess in reais, SHALL NOT show the synchronized available credit and SHALL NOT offer the send action
- **AND** the synchronized available credit SHALL be shown again when the draft changes

#### Scenario: Blocked by the current customer status

- **WHEN** the current check finds a customer that is no longer active
- **THEN** the builder SHALL show the status as the reason and SHALL NOT offer the send action

#### Scenario: Verification unavailable

- **WHEN** the check answers unavailable, fails or returns an invalid response
- **THEN** the builder SHALL say the credit could not be verified, SHALL NOT confirm it and SHALL offer to try again

#### Scenario: Draft no longer accessible or editable

- **WHEN** the check is refused because the draft is missing or no longer a draft
- **THEN** the builder SHALL explain it as for a refused save

#### Scenario: Repeated activation

- **WHEN** the actor activates the send action again while a check is running
- **THEN** only one check SHALL be made

#### Scenario: Draft changes after or during a check

- **WHEN** the actor changes the draft after a result, or before a running check answers
- **THEN** the builder SHALL NOT show that result for the changed draft

#### Scenario: No send action without a released and saved draft

- **WHEN** the saved decision is a block, or a change is pending or failed
- **THEN** the builder SHALL NOT offer the send action

#### Scenario: Draft without items

- **WHEN** the draft has no items, even with an allowed decision
- **THEN** the builder SHALL NOT offer the send action

#### Scenario: Use the check on a narrow screen

- **WHEN** an actor checks the credit by keyboard at 390 px
- **THEN** the action and its result SHALL be usable without horizontal page scrolling
