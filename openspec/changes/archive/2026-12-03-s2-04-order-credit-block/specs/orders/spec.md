## MODIFIED Requirements

### Requirement: Save changes and show the credit comparison

The builder SHALL save valid changes automatically and show whether a change is saved or needs another attempt. It SHALL show the saved unit price and the current subtotal, total and available credit in reais. It SHALL present the backend's credit decision for the saved draft using visible and accessible text, for sellers and managers and for drafts with or without an assigned seller. An allowed decision SHALL show “Crédito liberado”. A customer status block SHALL explain the customer's status as the reason. An insufficient credit decision SHALL show the total, available credit and amount over the limit in reais. The decision SHALL update when a save succeeds or a draft is reopened, and a credit block SHALL leave valid edits saveable. A save conflict or failure SHALL be shown to the user. A save refused because a product is missing or inactive SHALL be explained as such, without displaying server text. The builder SHALL work at 390 px without horizontal scrolling. The submission action SHALL become available through S2-06.

#### Scenario: Reopen a saved draft

- **WHEN** an authorized actor makes a valid change, sees it saved, leaves the page and reopens its URL
- **THEN** the draft displays the saved quantities, prices, total and latest credit decision returned by the server

#### Scenario: Show credit release for an eligible draft

- **WHEN** a draft opens with an allowed credit decision, including when the total equals the available credit
- **THEN** the editor shows “Crédito liberado” beside the order amounts and the S2-04 editor has no submission action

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
